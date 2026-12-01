import { useMutation } from '@tanstack/react-query';

import { deleteAccount } from '@/api/account';
import { requestEmailCode, signInWithGoogle, signOut, verifyEmailCode } from '@/api/auth';

export function useRequestEmailCode() {
  return useMutation({ mutationFn: (email: string) => requestEmailCode(email) });
}

export function useVerifyEmailCode() {
  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) => verifyEmailCode(email, code),
  });
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut });
}

export function useDeleteAccount() {
  return useMutation({ mutationFn: deleteAccount });
}

export function useGoogleSignIn() {
  return useMutation({ mutationFn: signInWithGoogle });
}
