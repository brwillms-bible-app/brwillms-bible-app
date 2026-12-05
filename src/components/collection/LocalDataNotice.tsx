import { LOCAL_DATA_NOTICE } from "@/lib/reflections";

export function LocalDataNotice() {
  return (
    <p className="fineprint local-data-notice" data-testid="local-data-notice">
      {LOCAL_DATA_NOTICE}
    </p>
  );
}
