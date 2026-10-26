import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteDocument, getDocuments, getFiles, uploadDocument } from "../api/document";
import { mapDocument, mapFile } from "../lib";

const documentsKey = (applicationId: string) => ["application-documents", applicationId] as const;

export function useApplicationDocuments(applicationId: string) {
  return useQuery({
    queryKey: documentsKey(applicationId),
    queryFn: async ({ signal }) => (await getDocuments(applicationId, signal)).map(mapDocument),
  });
}

export function useUploadDocument(applicationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, title }: { file: File; title: string }) =>
      uploadDocument(applicationId, file, title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsKey(applicationId) }),
  });
}

export function useDeleteDocument(applicationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) => deleteDocument(applicationId, documentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsKey(applicationId) }),
  });
}

export function useGeneratedFiles(applicationId: string) {
  return useQuery({
    queryKey: ["application-files", applicationId],
    queryFn: async ({ signal }) => (await getFiles(applicationId, signal)).map(mapFile),
    staleTime: 0,
    refetchOnMount: "always",
  });
}
