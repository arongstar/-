// 허브(여러 사이트를 모아 보여 주는 곳)가 읽어 가는 사이트 정보 파일: /hub.json
// 빌드할 때마다 교안·슬라이드 목록에서 자동으로 만들어져요. 직접 고칠 필요가 없어요.
// 강사 이름 같은 개인 정보는 넣지 않아요.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../site.config';

const day = (d: Date) => d.toISOString().slice(0, 10);

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const origin = (site?.origin ?? '').replace(/\/$/, '');
  const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${origin}${base}/${path.replace(/^\//, '')}`);

  const lessons = (await getCollection('lessons', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
  const decks = new Set((await getCollection('decks')).map((d) => d.id));
  const siteCount = (await getCollection('sites')).length;

  const body = {
    version: 1,
    type: 'lesson-site',
    name: SITE.title,
    shortName: SITE.shortTitle,
    description: SITE.description,
    url: abs('/'),
    image: abs('/images/covers/home.jpg'),
    language: 'ko',
    audience: '초등 교사',
    updated: lessons.length ? day(lessons[0].data.date) : null,
    counts: { lessons: lessons.length, sites: siteCount },
    links: { lessons: abs('/#lessons'), sites: abs('/sites') },
    tags: [...new Set(lessons.flatMap((l) => l.data.tags))],
    lessons: lessons.map((l) => ({
      id: l.id,
      title: l.data.title,
      summary: l.data.summary,
      date: day(l.data.date),
      duration: l.data.duration ?? null,
      audience: l.data.audience,
      tags: l.data.tags,
      url: abs(`/lessons/${l.id}/`),
      image: l.data.cover ? abs(l.data.cover) : null,
      pdf: abs(`/pdf/${l.id}.pdf`),
      slides: decks.has(l.id) ? abs(`/slides/${l.id}/`) : null,
      slidesPdf: decks.has(l.id) ? abs(`/pdf/${l.id}-slides.pdf`) : null,
    })),
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
