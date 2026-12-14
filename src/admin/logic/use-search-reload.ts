import { useEffect, useRef, useState } from 'react';

const SEARCH_DELAY_MS = 300;

/**
 * The search box of a list that the backend filters: the box keeps what the admin types, and after a short pause `query`
 * changes and `onSearch` runs (call the resource's `reload` there: `useAdminResource` loads only on `reload`, and its load
 * function reads the new query after the render).
 */
export function useSearchReload(onSearch: () => void): { text: string; setText: (next: string) => void; query: string } {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const shown = useRef('');
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  useEffect(() => {
    if (text === shown.current) {
      return;
    }
    const timer = setTimeout(() => {
      shown.current = text;
      setQuery(text);
      onSearchRef.current();
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return { text, setText, query };
}
