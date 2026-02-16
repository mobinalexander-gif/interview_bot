import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type GenerateFeedbackRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useFeedbackHistory() {
  return useQuery({
    queryKey: [api.feedback.history.path],
    queryFn: async () => {
      const res = await fetch(api.feedback.history.path);
      if (!res.ok) throw new Error("Failed to fetch history");
      return api.feedback.history.responses[200].parse(await res.json());
    },
  });
}

export function useGenerateFeedback() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: GenerateFeedbackRequest) => {
      // Validate input before sending using the schema from routes if possible, 
      // or just trust the type system as the route input schema is strict.
      const res = await fetch(api.feedback.generate.path, {
        method: api.feedback.generate.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        if (res.status === 400 || res.status === 500) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to generate feedback");
        }
        throw new Error("An unexpected error occurred");
      }

      return api.feedback.generate.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.feedback.history.path] });
      toast({
        title: "Feedback Generated",
        description: "The AI has crafted a professional response for you.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: error.message,
      });
    },
  });
}

export function useCollectiveFeedback() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { limit?: number; sentiment: "positive" | "negative" }) => {
      const res = await fetch(api.feedback.collective.path, {
        method: api.feedback.collective.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: data.limit ?? 10, sentiment: data.sentiment }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to generate collective feedback");
      }

      return api.feedback.collective.responses[200].parse(await res.json());
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Summary Failed",
        description: error.message,
      });
    },
  });
}
