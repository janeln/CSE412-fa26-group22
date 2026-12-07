// Create and delete users in the `USER` table.
import { supabase } from './client.js';
import { deleteImages } from './images.js';

// Basic SHA-256 hash in browser for starter demo only.
export async function hashPassword(password) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function createUser({ username, email, password }) {
  const { data, error } = await supabase
    .from('USER')
    .insert({ username, email, password_hash: await hashPassword(password) })
    .select('user_id')
    .single();
  if (error) throw error;
  return data.user_id;
}

// Delete a user along with their posts, replies, images, tags, and mentions.
// Child rows are deleted first because of the foreign keys on USER.
export async function deleteUserCascade(userId) {
  const { data: posts, error: postErr } = await supabase
    .from('post').select('post_id').eq('user_id', userId);
  if (postErr) throw postErr;
  const postIds = posts.map(p => p.post_id);

  const replyIds = new Set();
  const { data: ownReplies, error: ownErr } = await supabase
    .from('reply').select('reply_id').eq('user_id', userId);
  if (ownErr) throw ownErr;
  ownReplies.forEach(r => replyIds.add(r.reply_id));

  if (postIds.length) {
    const { data: postReplies, error } = await supabase
      .from('reply').select('reply_id').in('post_id', postIds);
    if (error) throw error;
    postReplies.forEach(r => replyIds.add(r.reply_id));
  }
  const allReplyIds = [...replyIds];

  if (allReplyIds.length) {
    // Keep replies that answered a deleted reply by making them top-level
    const { error: detachErr } = await supabase
      .from('reply').update({ parent_reply_id: null }).in('parent_reply_id', allReplyIds);
    if (detachErr) throw detachErr;

    const { data: replyImages, error } = await supabase
      .from('image').select('image_id, file_path').in('reply_id', allReplyIds);
    if (error) throw error;
    await deleteImages(replyImages);

    const { error: mentionErr } = await supabase.from('mentions').delete().in('reply_id', allReplyIds);
    if (mentionErr) throw mentionErr;
  }

  if (postIds.length) {
    const { data: postImages, error } = await supabase
      .from('image').select('image_id, file_path').in('post_id', postIds);
    if (error) throw error;
    await deleteImages(postImages);

    const { error: discussErr } = await supabase.from('discusses').delete().in('post_id', postIds);
    if (discussErr) throw discussErr;
  }

  const { error: userMentionErr } = await supabase.from('mentions').delete().eq('user_id', userId);
  if (userMentionErr) throw userMentionErr;

  if (allReplyIds.length) {
    const { error } = await supabase.from('reply').delete().in('reply_id', allReplyIds);
    if (error) throw error;
  }

  if (postIds.length) {
    const { error } = await supabase.from('post').delete().in('post_id', postIds);
    if (error) throw error;
  }

  const { data: deleted, error: userErr } = await supabase
    .from('USER').delete().eq('user_id', userId).select('user_id').maybeSingle();
  if (userErr) throw userErr;
  if (!deleted) throw new Error(`User #${userId} could not be deleted.`);
}
