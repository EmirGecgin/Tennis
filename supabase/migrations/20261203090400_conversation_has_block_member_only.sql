-- Faz 3 kapanış: `conversation_has_block` yalnızca üyesi olduğun sohbet için cevap versin.
-- Önceki hâli, sohbet kimliğini bilen üye olmayan birine oradaki biriyle arasında engel olup
-- olmadığını söyleyebiliyordu. Policy'ler zaten üyelik şartı koyduğu için davranış değişmez.
create or replace function public.conversation_has_block(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_conversation_member(conversation)
    and exists (
      select 1 from public.conversation_members m
      where m.conversation_id = conversation
        and m.user_id <> (select auth.uid())
        and public.is_blocked_with(m.user_id)
    );
$$;
