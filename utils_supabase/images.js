// Image helpers: upload to Supabase Storage + track rows in the `image` table.
import { supabase } from './client.js';

export const IMAGE_BUCKET = 'post-images';
export const MAX_IMAGES = 4;               // per post / per reply
export const MAX_BYTES = 5 * 1024 * 1024;  // 5 MB each

// Returns an error message string, or null if the files are fine.
export function validateImageFiles(files, alreadyAttached = 0) {
  if (alreadyAttached + files.length > MAX_IMAGES) {
    return `You can attach at most ${MAX_IMAGES} images (${alreadyAttached} already attached).`;
  }
  for (const file of files) {
    if (!file.type.startsWith('image/')) return `"${file.name}" is not an image.`;
    if (file.size > MAX_BYTES) return `"${file.name}" is larger than ${MAX_BYTES / 1024 / 1024} MB.`;
  }
  return null;
}

// Upload files and insert one `image` row per file. Pass postId OR replyId.
export async function uploadImages(files, { postId = null, replyId = null }) {
  const folder = postId ? `post-${postId}` : `reply-${replyId}`;

  for (const file of files) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${folder}/${crypto.randomUUID()}.${ext || 'png'}`;

    const { error: uploadError } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);

    const { error: insertError } = await supabase.from('image').insert({
      file_path: urlData.publicUrl,
      post_id: postId,
      reply_id: replyId
    });
    if (insertError) {
      await supabase.storage.from(IMAGE_BUCKET).remove([path]); // don't leave orphan files
      throw insertError;
    }
  }
}

function storagePathFromUrl(url) {
  const marker = `/${IMAGE_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
}

// Delete image rows (and their files in Storage).
export async function deleteImages(images) {
  for (const img of images) {
    const { error } = await supabase.from('image').delete().eq('image_id', img.image_id);
    if (error) throw error;

    const path = storagePathFromUrl(img.file_path);
    if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path]);
  }
}

// Used by the edit dialogs: remove ticked images, then upload new ones.
// Returns null on success or an Error (same convention as edit-dialog's onSave).
export async function applyImageChanges({ existing = [], removeImageIds = [], newFiles = [], postId = null, replyId = null }) {
  const remaining = existing.length - removeImageIds.length;
  const problem = validateImageFiles(newFiles, remaining);
  if (problem) return new Error(problem);

  try {
    await deleteImages(existing.filter(img => removeImageIds.includes(img.image_id)));
    await uploadImages(newFiles, { postId, replyId });
    return null;
  } catch (error) {
    return error;
  }
}