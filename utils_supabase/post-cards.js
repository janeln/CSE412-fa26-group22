// Read-only post card used by the character and tag (title) pages.
import { supabase, escapeHtml, formatDate, userLink } from './client.js';

export const POST_CARD_SELECT = `
  post_id, user_id, subject, excerpt, body, created_at,
  author:USER!user_id ( username ),
  primary_title:title!post_title_id_fkey ( title_id, name ),
  secondary_title:title!post_secondary_title_id_fkey ( title_id, name ),
  discusses ( character ( character_id, name ) ),
  image ( image_id, file_path )
`;

export function renderPostCard(post) {
  const preview = post.excerpt || post.body.slice(0, 140);
  const chars = (post.discusses || []).map(d => d.character).filter(Boolean);
  const images = post.image || [];

  return `
    <article class="card post-card">
      <div class="meta">
        Posted by <strong>${userLink(post.user_id, post.author?.username)}</strong>
        · ${formatDate(post.created_at)}
      </div>
      <h3><a href="post.html?id=${post.post_id}">${escapeHtml(post.subject)}</a></h3>
      <p>${escapeHtml(preview)}</p>
      ${images.length ? `
        <div class="image-gallery thumbs">
          ${images.map(img => `<img src="${escapeHtml(img.file_path)}" alt="Post attachment" loading="lazy" />`).join('')}
        </div>` : ''}
      <div class="tag-list">
        ${post.primary_title ? `<a class="tag" href="title.html?id=${post.primary_title.title_id}">${escapeHtml(post.primary_title.name)}</a>` : ''}
        ${post.secondary_title ? `<a class="tag" href="title.html?id=${post.secondary_title.title_id}">${escapeHtml(post.secondary_title.name)}</a>` : ''}
        ${chars.map(c => `<a class="tag" href="character.html?id=${c.character_id}">#${escapeHtml(c.name)}</a>`).join('')}
      </div>
    </article>
  `;
}

export async function loadPostsByIds(ids) {
  if (!ids.length) return { data: [], error: null };
  return supabase.from('post').select(POST_CARD_SELECT).in('post_id', ids).order('created_at', { ascending: false });
}