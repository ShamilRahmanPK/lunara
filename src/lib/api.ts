import { NextResponse } from 'next/server';
import { toErrorResponse } from './errors';

/** Runs a handler body and converts any thrown error into `{ error: { code, message } }`. */
export async function run(fn: () => Promise<unknown>, status = 200) {
  try {
    return NextResponse.json(await fn(), { status });
  } catch (e) {
    const { status: s, body } = toErrorResponse(e);
    if (s >= 500) console.error(e);
    return NextResponse.json(body, { status: s });
  }
}
