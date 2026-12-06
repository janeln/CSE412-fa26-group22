import { supabase } from './client.js';

export async function deleteOwnedRecord({ table, idColumn, id, userId, label }) {
  const confirmed = window.confirm(`Delete this ${label}? This action cannot be undone.`);
  if (!confirmed) return false;

  const { data, error } = await supabase
    .from(table)
    .delete()
    .eq(idColumn, id)
    .eq('user_id', userId)
    .select(idColumn)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error(`This ${label} could not be deleted for the active user.`);

  return true;
}