// Create client
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = "https://aipbazrmumnapyqjafnr.supabase.co";
const supabaseKey = "sb_publishable_CjJp8lojH4FseJJKjzV15w_3cDsDbuy";

export const supabase = createClient(supabaseUrl, supabaseKey);

// Helper functions
export function getCurrentUserId() {
  return Number(localStorage.getItem('current_user_id')) || 1;
}

export function setCurrentUserId(id) {
  localStorage.setItem('current_user_id', String(id));
}

// Prevent HTML injection when rendering database strings
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString();
}

// Link to a user's profile page (user.html?id=...)
export function userLink(userId, username) {
  const name = escapeHtml(username || 'Unknown');
  return userId ? `<a class="user-link" href="user.html?id=${userId}">${name}</a>` : name;
}
