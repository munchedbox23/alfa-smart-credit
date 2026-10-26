import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { UiIcon } from "@shared/assets";

import { Panel, Trigger, Wrapper } from "./styles";

interface IProps {
  label: string;
  children: ReactNode;
  align?: "start" | "end";
  wide?: boolean;
}

export function InfoPopover(props: IProps) {
  const { label, children, align = "start", wide = false } = props;
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <Wrapper ref={wrapperRef}>
      <Trigger
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((current) => !current)}
      >
        <UiIcon name="info" />
      </Trigger>
      {isOpen && (
        <Panel id={panelId} role="dialog" aria-label={label} $align={align} $wide={wide}>
          {children}
        </Panel>
      )}
    </Wrapper>
  );
}
