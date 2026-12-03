import { useEffect, useId, useRef, useState } from "react";
import { searchPlaces } from "../services/photon";
import Icon from "./Icon";

const DEBOUNCE_MS = 260;

const LocationAutocomplete = ({
  id,
  label = "Area / town / postcode",
  value,
  validated = false,
  onChangeText,
  onSelectPlace,
  onBlur,
  placeholder = "e.g. London, SE1",
  hint = "Search and choose a town, neighbourhood, or postcode.",
  error = "",
  autoComplete = "off",
}) => {
  const uid = useId().replace(/:/g, "");
  const inputId = id || `loc-${uid}`;
  const listId = `${inputId}-listbox`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const rootRef = useRef(null);
  const skipSearchRef = useRef(false);

  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const handleOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return undefined;
    }

    const q = String(value || "").trim();
    if (validated || q.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setLookupError("");
      if (q.length < 2) setOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setLookupError("");
      try {
        const results = await searchPlaces(q, { limit: 6, signal: controller.signal });
        if (controller.signal.aborted) return;
        setSuggestions(results);
        setActiveIndex(results.length > 0 ? 0 : -1);
        setOpen(true);
      } catch (err) {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setSuggestions([]);
        setLookupError("Couldn't reach location search. Check your connection.");
        setOpen(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, validated]);

  const choose = (place) => {
    skipSearchRef.current = true;
    setOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);
    setLookupError("");
    onSelectPlace?.(place);
  };

  const handleKeyDown = (event) => {
    if (!open || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((idx) => (idx + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((idx) => (idx <= 0 ? suggestions.length - 1 : idx - 1));
    } else if (event.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault();
      choose(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const describedBy = error ? errorId : hintId;

  return (
    <div className="field location-autocomplete" ref={rootRef}>
      <div className="location-label-row">
        <label htmlFor={inputId}>{label}</label>
        {validated && (
          <span className="location-verified" aria-label="Validated location">
            <Icon name="check" size={12} /> Verified
          </span>
        )}
      </div>

      <div className="location-input-wrap">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && activeIndex >= 0 && suggestions[activeIndex]
              ? `${listId}-opt-${activeIndex}`
              : undefined
          }
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={(event) => {
            onChangeText?.(event.target.value);
          }}
          onFocus={() => {
            if (!validated && suggestions.length > 0) setOpen(true);
          }}
          onBlur={onBlur}
          onKeyDown={handleKeyDown}
        />
        {loading && (
          <span className="location-spinner" aria-hidden="true">
            Searching…
          </span>
        )}
      </div>

      {open && (
        <div className="location-dropdown" id={listId} role="listbox" aria-label="Suggested places">
          {lookupError ? (
            <p className="location-empty">{lookupError}</p>
          ) : suggestions.length === 0 && !loading ? (
            <p className="location-empty">No matching places found. Try a nearby town or city.</p>
          ) : (
            suggestions.map((place, index) => {
              const active = index === activeIndex;
              return (
                <button
                  key={place.id}
                  id={`${listId}-opt-${index}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`location-option${active ? " is-active" : ""}`}
                  onMouseDown={(event) => {
                    // Select before input blur fires
                    event.preventDefault();
                    choose(place);
                  }}
                >
                  <Icon name="pin" size={14} className="location-option-icon" />
                  <span className="location-option-text">
                    <strong>{place.primary}</strong>
                    {place.secondary && <span>{place.secondary}</span>}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default LocationAutocomplete;
