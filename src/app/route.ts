import { NextResponse } from 'next/server';

const GET = () => {
    return new NextResponse(null, { status: 404 });
};

export { GET };
