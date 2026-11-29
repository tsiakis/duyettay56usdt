import { UAParser } from 'ua-parser-js';

export const getDeviceLabel = (): string => {
    const parser = new UAParser(navigator.userAgent);
    const device = parser.getDevice();
    const os = parser.getOS();
    const browser = parser.getBrowser();

    const deviceName = device.model || device.type || 'Desktop';
    const osName = [os.name, os.version].filter(Boolean).join(' ');
    const browserName = browser.name || '';

    return [deviceName, osName, browserName].filter(Boolean).join(' · ');
};
