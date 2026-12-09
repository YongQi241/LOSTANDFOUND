import { useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';

// A signed URL may expire while a tab stays open. Refresh once, then stop:
// a permanently missing object must not cause an endless API request loop.
export function SignedImage({ src, alt, retry, lazy = false }: {
  src: string; alt: string; retry: () => Promise<unknown>; lazy?: boolean;
}) {
  const retried = useRef(false); const [failedSource, setFailedSource] = useState('');
  if (failedSource === src) return <div className="image-placeholder"><ImageIcon size={44} aria-hidden="true" /><span>Chưa tải được ảnh</span></div>;
  return <img src={src} alt={alt} loading={lazy ? 'lazy' : undefined} onError={() => {
    setFailedSource(src);
    if (retried.current) return;
    retried.current = true; void retry().catch(() => undefined);
  }} />;
}
