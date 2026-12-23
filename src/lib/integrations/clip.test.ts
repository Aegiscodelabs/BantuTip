import { expect, it } from 'vitest';
import { clip } from './clip';

it('accepts public tracks and videos and drops incoming parameters', () => {
  expect(clip('https://soundcloud.com/artist/song?secret=abc')?.canonical).toBe('https://soundcloud.com/artist/song');
  expect(clip('https://youtube.com/watch?v=abcdefghijk&t=2')?.canonical).toBe('https://youtu.be/abcdefghijk');
  expect(clip('https://youtube.com.example/watch?v=abcdefghijk')).toBeNull();
  expect(clip('https://soundcloud.com/artist/song/private')).toBeNull();
});
