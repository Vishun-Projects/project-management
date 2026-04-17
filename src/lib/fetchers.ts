export const fetcher = (url: string) => fetch(url).then((res) => res.json());

export const projectsFetcher = () => fetcher("/api/projects");

export const tasksFetcher = (projectId?: string, summary: boolean = false) => 
  fetcher(`/api/tasks${projectId ? `?projectId=${projectId}` : ""}${summary ? `${projectId ? '&' : '?'}summary=true` : ""}`);
