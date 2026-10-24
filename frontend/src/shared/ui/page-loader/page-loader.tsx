import { Spinner } from "@alfalab/core-components-spinner";
import { Typography } from "@alfalab/core-components-typography";

import { Container } from "./styles";

interface IProps {
  label?: string;
  fullPage?: boolean;
}

export function PageLoader(props: IProps) {
  const { label = "Загрузка страницы…", fullPage = false } = props;

  return (
    <Container as={fullPage ? "main" : "div"} role="status" $fullPage={fullPage}>
      <span aria-hidden="true">
        <Spinner visible preset={24} />
      </span>
      <Typography.Text view="primary-medium" color="secondary">
        {label}
      </Typography.Text>
    </Container>
  );
}
