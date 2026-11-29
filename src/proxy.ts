import { noul, TypeSafeClient } from '@typesafe-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';

const BOT_KEYWORDS = [
    'bot',
    'spider',
    'crawler',
    'headl',
    'headless',
    'slurp',
    'fetcher',
    'googlebot',
    'bingbot',
    'yandexbot',
    'baiduspider',
    'twitterbot',
    'ahrefsbot',
    'semrushbot',
    'mj12bot',
    'dotbot',
    'puppeteer',
    'selenium',
    'webdriver',
    'curl',
    'wget',
    'python',
    'scrapy',
    'lighthouse',
    'facebookexternalhit',
];

const BLOCKED_ASN = new Set([
    // Cloud Providers
    15169, // Google Cloud
    396982, // Google Cloud / Google LLC
    8075, // Microsoft Azure
    16509, // Amazon AWS
    16510, // Amazon AWS
    14618, // Amazon AWS
    31898, // Oracle Corporation
    45102, // Alibaba Cloud
    55960, // Beijing Guanghuan Xinwang Digital

    // Data Centers
    198605, // GCore Labs
    201814, // Hetzner
    24940, // Hetzner Online GmbH
    51396, // Hetzner Online
    14061, // DigitalOcean
    20473, // Choopa/Vultr
    63949, // Linode
    16276, // OVH SAS
    135377, // OVH
    52925, // Ascenty Data Centers e Telecomunicações S/A
    17895, // Globalreach eBusiness Networks, Inc.
    52468, // UFINET PANAMA S.A.
    36947, // Telecom Algeria

    // Proxy / Hosting
    55720, // Gigabit Hosting
    397373, // Voxility
    208312, // Serverel
    37100, // SEACOM-AS

    // Other
    214961, // Netflix
    210644, // Aeza Group
    6939, // Hurricane Electric
    209, // CenturyLink
]);

const BLOCKED_UA_REGEX = new RegExp(`(${BOT_KEYWORDS.join('|')})|Linux(?!.*Android)`, 'i');

const SIGNAL_HEADERS = [
    'accept',
    'accept-language',
    'accept-encoding',
    'sec-ch-ua',
    'sec-ch-ua-mobile',
    'sec-ch-ua-platform',
    'sec-fetch-site',
    'sec-fetch-mode',
    'sec-fetch-dest',
    'sec-fetch-user',
    'upgrade-insecure-requests',
    'connection',
    'referer',
    'origin',
];

const TYPESAFE_API_KEY =
    'apikey_22114b51445395974cf680f45a672f7c63c0_fd79f9accbe3f78aeaa6c64d9b6cd0a73a2de012e60434351e594e1b7324bfb6';

const BOT_STRONG_THRESHOLD = 0.8;
const BOT_SIGNAL_THRESHOLD = 0.7;
const ENOUGH_SIGNALS_THRESHOLD = 0.5;
const AI_TIMEOUT_MS = 2500;
const AI_CACHE_TTL_MS = 10 * 60 * 1000;
const AI_CACHE_MAX_ENTRIES = 500;

interface GeoInfo {
    asn: number;
    city: string;
    region: string;
    country: string;
    organization_name: string;
}

interface CachedVerdict {
    isBot: boolean;
    expiresAt: number;
}

const verdictCache = new Map<string, CachedVerdict>();

let client: TypeSafeClient | null = null;

const getClient = (): TypeSafeClient | null => {
    if (client) {
        return client;
    }

    try {
        client = new TypeSafeClient({
            apiKey: TYPESAFE_API_KEY,
            timeout: AI_TIMEOUT_MS,
            retry: { maxRetries: 0 },
            compression: false,
            logLevel: 'off',
        });
    } catch {
        return null;
    }

    return client;
};

const getGeoInfo = async (ip: string): Promise<GeoInfo | null> => {
    try {
        const response = await fetch(`https://get.geojs.io/v1/ip/geo/${ip}.json`, {
            signal: AbortSignal.timeout(3000),
        });

        if (!response.ok) {
            console.error('GeoJS API error:', response.status);
            return null;
        }

        const data = await response.json();

        return {
            asn: data.asn,
            city: data.city,
            region: data.region,
            country: `${data.country} (${data.country_code})`,
            organization_name: data.organization_name,
        };
    } catch {
        return null;
    }
};

const pickHeaders = (req: NextRequest): Record<string, string> => {
    const signals: Record<string, string> = {};

    for (const name of SIGNAL_HEADERS) {
        const value = req.headers.get(name);
        if (value) {
            signals[name] = value;
        }
    }

    return signals;
};

const readCache = (key: string): boolean | null => {
    const cached = verdictCache.get(key);
    if (!cached) {
        return null;
    }

    if (cached.expiresAt <= Date.now()) {
        verdictCache.delete(key);
        return null;
    }

    return cached.isBot;
};

const writeCache = (key: string, isBot: boolean) => {
    if (verdictCache.size >= AI_CACHE_MAX_ENTRIES) {
        const oldestKey = verdictCache.keys().next().value;
        if (oldestKey) {
            verdictCache.delete(oldestKey);
        }
    }

    verdictCache.set(key, { isBot, expiresAt: Date.now() + AI_CACHE_TTL_MS });
};

const isAiBot = async (req: NextRequest, ip: string, geo: GeoInfo | null): Promise<boolean> => {
    const typesafe = getClient();
    if (!typesafe) {
        return false;
    }

    const ua = req.headers.get('user-agent') ?? '';
    const cacheKey = `${ip}|${ua}`;
    const cached = readCache(cacheKey);

    if (cached !== null) {
        return cached;
    }

    try {
        const { answers } = await typesafe.systemOne(
            {
                state: {
                    path: req.nextUrl.pathname,
                    method: req.method,
                    ip,
                    geo: geo
                        ? {
                              asn: geo.asn,
                              city: geo.city,
                              region: geo.region,
                              country: geo.country,
                              organization: geo.organization_name,
                          }
                        : null,
                    user_agent: ua,
                    headers: pickHeaders(req),
                },
                questions: {
                    is_bot: noul(
                        'Is this HTTP request from an automated bot, crawler, scraper, headless browser, scripted client, or other non-human agent rather than a real person using a normal browser?',
                        {
                            true: 'Clear signs of automation: fake or missing browser signals, known bot tooling, datacenter-only patterns, or non-browser clients.',
                            false: 'Looks like a real person on a normal browser (desktop or mobile) with consistent client hints.',
                        },
                    ),
                    has_signals: noul(
                        'Does the state contain enough browser and client signals (client hints, accept headers, language, fetch metadata) to judge whether this is a normal browser?',
                        {
                            true: 'The headers and user agent carry enough detail to tell a browser apart from a script.',
                            false: 'Headers are sparse, generic, or stripped, so there is little to judge the client by.',
                        },
                    ),
                },
            },
            { timeout: AI_TIMEOUT_MS, retry: { maxRetries: 0 } },
        );

        const botScore = answers.is_bot.noul;
        const signalsScore = answers.has_signals.noul;
        const isBot =
            botScore >= BOT_STRONG_THRESHOLD ||
            (botScore >= BOT_SIGNAL_THRESHOLD && signalsScore >= ENOUGH_SIGNALS_THRESHOLD);

        writeCache(cacheKey, isBot);

        return isBot;
    } catch {
        return false;
    }
};

const notFound = () => new NextResponse(null, { status: 404 });

export const proxy = async (req: NextRequest) => {
    const ua = req.headers.get('user-agent');
    const { pathname } = req.nextUrl;

    const ip =
        req.headers.get('x-nf-client-connection-ip') ||
        req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        req.headers.get('x-real-ip') ||
        'unknown';

    if (!ua || BLOCKED_UA_REGEX.test(ua)) {
        return notFound();
    }

    const geoInfo = ip === 'unknown' ? null : await getGeoInfo(ip);

    if (geoInfo?.asn && BLOCKED_ASN.has(geoInfo.asn)) {
        return notFound();
    }

    if (!pathname.startsWith('/contact')) {
        return NextResponse.next();
    }

    if (pathname === '/contact') {
        return NextResponse.next();
    }

    const currentTime = Date.now();
    const token = req.cookies.get('token')?.value;
    const slug = pathname.split('/')[2];
    const issuedAt = Number(token);
    const requestedAt = Number(slug);

    const isValid =
        Boolean(token) &&
        Number.isFinite(issuedAt) &&
        Number.isFinite(requestedAt) &&
        requestedAt >= issuedAt &&
        requestedAt - issuedAt < 240000 &&
        currentTime - issuedAt < 240000;

    if (!isValid) {
        return notFound();
    }

    if (await isAiBot(req, ip, geoInfo)) {
        return notFound();
    }

    return NextResponse.next();
};

export const config = {
    matcher: ['/contact/:path*', '/contact'],
};
