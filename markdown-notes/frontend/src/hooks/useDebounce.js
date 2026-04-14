import { useState, useEffect } from "react";

/**
 * Returns a debounced version of `value`.
 * The debounced value only updates after `delay` ms of inactivity.
 *
 * Usage:
 *   const debouncedSearch = useDebounce(searchTerm, 400);
 *   const debouncedContent = useDebounce(noteContent, 800);
 */
const useDebounce = (value, delay = 500) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // Cleanup on next render
  }, [value, delay]);

  return debounced;
};

export default useDebounce;
