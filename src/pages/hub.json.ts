/**
 * hub.json — 「아롱별 교실」 허브가 빌드할 때 읽어 가는 목록 (디지털·AI 연수 교안 사이트용)
 *
 * 넣는 곳: 교안 사이트 저장소(arongstar/-)의  src/pages/hub.json.ts  (이 파일 그대로)
 * 결과 주소: https://arongstar.kr/-/hub.json
 *
 * 교안(src/content/lessons)과 사이트 모음(src/data/sites.yaml)을 그대로 읽으므로,
 * 교안을 새로 올리면 이 파일은 손대지 않아도 허브에 자동으로 들어갑니다.
 * 사이트 가운데 subject(교과)를 적은 것은 직접 만든 수업 앱(type: app)으로 내보냅니다.
 * 제목·요약·날짜·태그·주소만 내보내고 개인정보는 넣지 않습니다.
 */
import type { APIRoute } from 'astro';
import { existsSync } from 'node:fs';
import { getCollection } from 'astro:content';
import { SITE } from '../site.config';
import { url } from '../lib/url';
import { lessonsWithDeck } from '../lib/deck';

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  // 배포할 때 SITE_URL 이 채워짐. 로컬 빌드에서는 실제 주소를 기본값으로 쓴다.
  const origin = site ?? new URL('https://arongstar.kr');
  const abs = (path: string) => new URL(url(path), origin).href;
  const ymd = (d: Date) => d.toISOString().slice(0, 10);

  const decks = await lessonsWithDeck();
  const lessons = (await getCollection('lessons', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .map((lesson) => {
      const d = lesson.data;
      const page = abs(`/lessons/${lesson.id}/`);
      const links = [
        { label: '교안 보기', url: page },
        ...(decks.has(lesson.id) ? [{ label: '발표 슬라이드', url: abs(`/slides/${lesson.id}/`) }] : []),
        { label: 'PDF', url: abs(`/pdf/${lesson.id}.pdf`) },
      ];
      return {
        id: lesson.id,
        type: 'lesson' as const,
        title: d.title,
        description: d.summary,
        url: page,
        date: ymd(d.date),
        tags: d.tags,
        emoji: '📘',
        duration: d.duration,
        links,
        thumbnail: d.cover ? abs(d.cover) : undefined,
      };
    });

  const all = await getCollection('sites');
  // 직접 만든 수업 앱: 교과 · 학년군 · 영역과 대표 그림까지 내보낸다 (허브의 「교과 수업 앱」)
  const apps = all
    .filter((s) => s.data.subject)
    .map((s) => ({
      id: `app-${s.id}`,
      type: 'app' as const,
      title: s.data.name,
      description: s.data.description,
      url: s.data.url,
      tags: [s.data.use],
      emoji: s.data.emoji ?? '🧩',
      subject: s.data.subject,
      grades: s.data.grades,
      area: s.data.area,
      units: s.data.units,
      thumbnail: existsSync(`public/tools/${s.id}/cover.jpg`) ? abs(`/tools/${s.id}/cover.jpg`) : undefined,
    }));
  const sites = all.filter((s) => !s.data.subject).map((s) => ({
    id: `site-${s.id}`,
    type: 'site' as const,
    title: s.data.name,
    description: s.data.description,
    url: s.data.url,
    tags: [s.data.category, s.data.use],
    emoji: '🔗',
  }));

  const feed = {
    version: 1,
    site: {
      id: 'lessons',
      title: SITE.title,
      url: abs('/'),
      updatedAt: lessons[0]?.date ?? ymd(new Date()),
    },
    items: [...lessons, ...apps, ...sites],
  };

  return new Response(JSON.stringify(feed, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
