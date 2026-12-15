import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { signUpload } from '@/lib/cloudinary';
import { requireActor } from '@/lib/session';

export const POST = (req: NextRequest) =>
  run(async () => {
    await requireActor();
    const body = await req.json().catch(() => ({}));
    return signUpload(body.resourceType === 'video' ? 'video' : 'image');
  });
