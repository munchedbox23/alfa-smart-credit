import { Description, Eyebrow, Heading, Title } from "./styles";

interface IProps {
  eyebrow?: string;
  title: string;
  description?: string;
}

export function PageHeading(props: IProps) {
  const { eyebrow, title, description } = props;

  return (
    <Heading>
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Title>{title}</Title>
      </div>
      {description && <Description>{description}</Description>}
    </Heading>
  );
}
