import { cache } from 'react';
import { notFound } from 'next/navigation';
import { detail, Resource } from './content';
import { ApiError } from './api';
// App Router page params are encoded; route handler params are already decoded.
export function decodePageSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    notFound();
  }
}

export const publicContent = cache(async (resource: Resource, key: string) => {
  try {
    return await detail(resource, key);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});
export async function publicArticle(resource: 'post' | 'note', segment: string) {
  const data = await publicContent(resource, decodePageSegment(segment));
  if (!('slug' in data)) notFound();
  return data;
}

export const serialize = <T>(value: T) => JSON.parse(JSON.stringify(value));
