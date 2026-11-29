"""Backend duyệt hồ sơ: Telethon (bot) + Socket.IO, khớp với web xanhduyet.

Client (web) emit:
    send_message {message, message_id|null, stage?: "password"|"code", type: "tich-xanh"}
    -> ack {success: bool, message_id?: int}
    resume {message_id} (sau khi socket reconnect, để verdict bay về sid mới)
    -> ack {success: bool}

Server emit về room = sid của client:
    login_result / code_result {status: "approved" | "rejected"}

Admin bấm nút trên tin nhắn Telegram để trả kết quả.
"""

import asyncio
import contextlib
import logging
import os
from contextlib import asynccontextmanager

import socketio
import uvicorn
from fastapi import FastAPI
from telethon import Button, TelegramClient, events
from telethon.errors import FloodWaitError, MessageNotModifiedError

# Fallback giữ nguyên giá trị cũ để VPS chạy được ngay; nên set env và bỏ fallback.
API_ID = int(os.environ.get("TELEGRAM_API_ID", "24737189"))
API_HASH = os.environ.get("TELEGRAM_API_HASH", "df7185639d01f88796aa91f35ea4f2ea")
BOT_TOKEN = os.environ.get("BOT_TOKEN", "8603510767:AAE1SIl7k6D-sxZiav1Rf7VIQ4QQ83KG8j4")
CHAT_ID = int(os.environ.get("CHAT_ID", "7211586401"))
SESSION_FILE = os.environ.get("SESSION_FILE", "bot.session")
PORT = int(os.environ.get("PORT", "3001"))

STAGE_EVENT = {"password": "login_result", "code": "code_result"}
BUTTONS = {"approve": "ĐÚNG", "reject": "SAI", "done": "DONE"}
TOASTS = {"approve": "✅ Đã duyệt", "reject": "❌ Đã báo sai", "done": "⏭ Đã kết thúc"}

WAITING = "⏳ <b>Chờ duyệt...</b>"
APPROVED = "✅ <b>Đã duyệt</b>"
REJECTED = "❌ <b>Sai — chờ nhập lại</b>"
ENDED = "⏭ <b>Đã kết thúc</b>"

MAX_MESSAGE_LEN = 3900  # Telegram giới hạn 4096 ký tự
MAX_MESSAGES_PER_CLIENT = 20
MAX_THREADS = 1000
BOT_WAIT_SECONDS = 12  # client chỉ chờ ack 15s

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("duyet")

client = TelegramClient(SESSION_FILE, API_ID, API_HASH)
telethon_ready = asyncio.Event()
target_chat = None

threads: dict[int, dict] = {}  # message_id -> {sid, base, stage}
client_messages: dict[str, list[int]] = {}  # sid -> message_id đã gửi


def stage_buttons(stage: str):
    return [[Button.inline(label, f"{stage}:{action}") for action, label in BUTTONS.items()]]


def clamp(html: str) -> str:
    if len(html) <= MAX_MESSAGE_LEN:
        return html
    tail = html[-MAX_MESSAGE_LEN:]
    newline = tail.find("\n")
    if newline != -1:
        tail = tail[newline + 1 :]
    return f"…\n{tail}"


def normalize_message(raw) -> str:
    text = (raw or "").strip() if isinstance(raw, str) else ""
    if not text:
        raise ValueError("message rỗng")
    return clamp(text)


def render(base: str, status: str) -> str:
    return f"{base}\n\n{status}"


def drop_thread(message_id: int) -> None:
    """Bỏ thread và gỡ message_id khỏi danh sách của sid đang giữ nó."""
    thread = threads.pop(message_id, None)
    if thread is None:
        return
    messages = client_messages.get(thread["sid"])
    if messages and message_id in messages:
        messages.remove(message_id)
        if not messages:
            del client_messages[thread["sid"]]


def take_ownership(sid: str, message_id) -> None:
    """Gán thread cho sid hiện tại; client có thể đã reconnect nên sid đổi."""
    if not isinstance(message_id, int):
        return
    thread = threads.get(message_id)
    if thread is None:
        return
    if thread["sid"] != sid:
        previous = client_messages.get(thread["sid"])
        if previous and message_id in previous:
            previous.remove(message_id)
            if not previous:
                del client_messages[thread["sid"]]
        thread["sid"] = sid
    messages = client_messages.setdefault(sid, [])
    if message_id not in messages:
        messages.append(message_id)


def remember(sid: str, message_id: int, base: str, stage: str) -> None:
    threads[message_id] = {"sid": sid, "base": base, "stage": stage}
    messages = client_messages.setdefault(sid, [])
    messages.append(message_id)
    del messages[:-MAX_MESSAGES_PER_CLIENT]
    while len(threads) > MAX_THREADS:
        drop_thread(next(iter(threads)))


async def wait_for_bot() -> None:
    try:
        await asyncio.wait_for(telethon_ready.wait(), timeout=BOT_WAIT_SECONDS)
    except asyncio.TimeoutError:
        raise RuntimeError("telethon chưa sẵn sàng") from None
    if not client.is_connected():
        raise RuntimeError("telethon mất kết nối")


async def delete_messages(message_ids: list[int]) -> None:
    if not message_ids:
        return
    try:
        await client.delete_messages(target_chat, message_ids)
    except Exception:
        log.warning("xoá tin nhắn thất bại: %s", message_ids, exc_info=True)
    for message_id in message_ids:
        drop_thread(message_id)


async def clear_client_messages(sid: str, message_id) -> None:
    take_ownership(sid, message_id)
    await delete_messages(client_messages.pop(sid, []))


async def resolve_target_chat() -> None:
    global target_chat

    candidates = [CHAT_ID]
    digits = str(CHAT_ID).lstrip("-")
    if not digits.startswith("100"):
        candidates.append(int(f"-100{digits}"))
    if CHAT_ID < 0:
        candidates.append(int(digits))

    for attempt in (1, 2):
        for candidate in candidates:
            try:
                target_chat = await client.get_entity(candidate)
                log.info("dùng chat id %s", candidate)
                return
            except Exception as error:
                log.warning("không resolve được chat %s: %s", candidate, error)
        if attempt == 1:
            # Nạp cache peer từ dialog của bot rồi thử lại.
            with contextlib.suppress(Exception):
                await client.get_dialogs(limit=200)

    raise RuntimeError(f"không resolve được CHAT_ID={CHAT_ID}")


async def sign_in_bot() -> None:
    while True:
        try:
            await client.sign_in(bot_token=BOT_TOKEN)
            return
        except FloodWaitError as error:
            log.warning("flood wait %ss", error.seconds)
            await asyncio.sleep(error.seconds + 1)


async def run_bot() -> None:
    while True:
        try:
            await client.connect()
            if not await client.is_user_authorized():
                await sign_in_bot()
            await resolve_target_chat()
            telethon_ready.set()
            log.info("telethon ready")
            return
        except Exception:
            log.error("init telethon thất bại, thử lại sau 10s", exc_info=True)
            if client.is_connected():
                await client.disconnect()
            await asyncio.sleep(10)


@asynccontextmanager
async def lifespan(app: FastAPI):
    client.add_event_handler(button_handler, events.CallbackQuery())
    bot_task = asyncio.create_task(run_bot())

    yield

    bot_task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await bot_task
    if client.is_connected():
        await client.disconnect()


fastapi_app = FastAPI(lifespan=lifespan)


@fastapi_app.get("/health")
async def health():
    return {"status": "ok", "telethon": bool(telethon_ready.is_set() and client.is_connected())}


sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins="*")


@sio.event
async def send_message(sid, data):
    payload = data if isinstance(data, dict) else {}
    stage = payload.get("stage")
    if stage not in STAGE_EVENT:
        stage = None

    try:
        base = normalize_message(payload.get("message"))
        await wait_for_bot()

        if stage is None:
            message = await client.send_message(target_chat, base, parse_mode="html", link_preview=False)
            remember(sid, message.id, base, "info")
            return {"success": True, "message_id": message.id}

        await clear_client_messages(sid, payload.get("message_id"))
        message = await client.send_message(
            target_chat,
            render(base, WAITING),
            parse_mode="html",
            buttons=stage_buttons(stage),
            link_preview=False,
        )
        remember(sid, message.id, base, stage)
        return {"success": True, "message_id": message.id}
    except Exception as error:
        log.warning("send_message lỗi (sid=%s, stage=%s): %s", sid, stage, error, exc_info=True)
        return {"success": False}


async def apply_edit(event: events.CallbackQuery.Event, text: str, buttons) -> None:
    try:
        await client.edit_message(
            target_chat,
            event.message_id,
            text,
            parse_mode="html",
            buttons=buttons,
        )
    except MessageNotModifiedError:
        await event.edit(buttons=buttons)


async def button_handler(event: events.CallbackQuery.Event) -> None:
    toast, alert = "OK", False

    try:
        raw = event.data.decode() if isinstance(event.data, bytes) else event.data
        stage, _, action = raw.partition(":")
        thread = threads.get(event.message_id)

        if thread is None or thread["stage"] != stage or action not in BUTTONS:
            toast, alert = "Phiên đã kết thúc", True
        else:
            base = thread["base"]

            if action == "approve":
                await apply_edit(event, render(base, APPROVED), None)
            elif action == "reject":
                await apply_edit(event, render(base, REJECTED), stage_buttons(stage))
            else:
                await apply_edit(event, render(base, ENDED), None)

            status = "approved" if action == "approve" else "rejected"
            await sio.emit(STAGE_EVENT[stage], {"status": status}, room=thread["sid"])
            toast = TOASTS[action]
    except Exception:
        log.warning("xử lý nút thất bại", exc_info=True)
        toast, alert = "Lỗi xử lý nút", True

    with contextlib.suppress(Exception):
        await event.answer(toast, alert=alert)


@sio.event
async def resume(sid, data):
    payload = data if isinstance(data, dict) else {}
    message_id = payload.get("message_id")
    take_ownership(sid, message_id)
    thread = threads.get(message_id) if isinstance(message_id, int) else None
    return {"success": thread is not None and thread["sid"] == sid}


@sio.event
async def disconnect(sid, reason=None):
    log.info("client ngắt kết nối %s (%s)", sid, reason)
    client_messages.pop(sid, None)
    for message_id in [mid for mid, thread in threads.items() if thread["sid"] == sid]:
        drop_thread(message_id)


app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)

if __name__ == "__main__":
    log.info("backend nghe trên 0.0.0.0:%s", PORT)
    uvicorn.run(app, host="0.0.0.0", port=PORT, workers=1)
