import TickImage from '@/assets/images/verified-badge.png';
import Image from 'next/image';
import type { CSSProperties, FC } from 'react';

interface TickIconProps {
    className?: string;
    size?: number;
    style?: CSSProperties;
}

const TickIcon: FC<TickIconProps> = ({ className, size = 18, style }) => (
    <Image
        src={TickImage}
        alt=''
        width={size}
        height={size}
        className={className}
        style={style}
    />
);

export default TickIcon;
