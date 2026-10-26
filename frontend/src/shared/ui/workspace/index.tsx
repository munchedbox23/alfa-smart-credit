import type { ReactNode } from "react";

import {
  Button,
  Card,
  Empty,
  EmptyTitle,
  Heading,
  HeadingNote,
  HeadingTitle,
  Pill,
  Tag,
  type WorkTone,
} from "./styles";

export type { WorkTone };
export { Button as WorkButton, Card as WorkCard, Pill as WorkPill, Tag as WorkTag };

interface IHeadingProps {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
}

export function WorkHeading(props: IHeadingProps) {
  const { title, note, action } = props;

  return (
    <Heading>
      <HeadingTitle>{title}</HeadingTitle>
      {note && <HeadingNote>{note}</HeadingNote>}
      {action}
    </Heading>
  );
}

interface IEmptyProps {
  title: string;
  text?: string;
  action?: ReactNode;
}

export function WorkEmpty(props: IEmptyProps) {
  const { title, text, action } = props;

  return (
    <Empty>
      <EmptyTitle>{title}</EmptyTitle>
      {text && <p>{text}</p>}
      {action}
    </Empty>
  );
}
