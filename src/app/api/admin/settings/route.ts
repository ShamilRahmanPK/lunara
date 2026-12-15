import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { getSettings, updateSettings } from '@/modules/cms/service';

export const GET = () =>
  run(async () => {
    await requireActor();
    return getSettings();
  });

export const PATCH = (req: NextRequest) =>
  run(async () => {
    const s = await updateSettings(await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return s;
  });
