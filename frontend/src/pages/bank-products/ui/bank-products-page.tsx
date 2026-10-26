import { useState } from "react";

import { useSession } from "@entities/session";
import {
  type IStaffProduct,
  useProductVersions,
  useStaffProducts,
} from "@entities/staff-application";
import { formatLongDate, formatMonths, formatRubles } from "@shared/lib";
import { PageLoader, WorkButton, WorkCard, WorkEmpty, WorkTag } from "@shared/ui";

import { FAMILY_TITLES, PRODUCTS_COPY } from "../constants";
import { ProductDialog } from "./product-dialog";
import {
  Buttons,
  Description,
  Grid,
  Head,
  Lead,
  Muted,
  Name,
  Page,
  Spec,
  Specs,
  Title,
  Top,
  VersionItem,
  Versions,
} from "./styles";

function VersionHistory(props: { id: string }) {
  const versions = useProductVersions(props.id);

  if (versions.isPending) {
    return <Muted>Загружаем историю…</Muted>;
  }

  return (
    <Versions aria-label={PRODUCTS_COPY.history}>
      {versions.data?.map((version) => (
        <VersionItem key={version.version}>
          <strong>
            {PRODUCTS_COPY.version(version.version)} · {formatLongDate(version.createdAt)}
          </strong>
          <span>
            {formatRubles(version.minAmount)} – {formatRubles(version.maxAmount)} ·{" "}
            {version.annualRate}% · {version.terms.map((term) => term).join(", ")} мес.
          </span>
          {version.note && <span>{version.note}</span>}
          {version.createdBy && <Muted>{version.createdBy}</Muted>}
        </VersionItem>
      ))}
    </Versions>
  );
}

function ProductCard(props: { product: IStaffProduct; canEdit: boolean; onEdit: () => void }) {
  const { product, canEdit, onEdit } = props;
  const { current } = product;
  const [open, setOpen] = useState(false);

  return (
    <WorkCard>
      <Top>
        <WorkTag $tone="violet">{FAMILY_TITLES[product.family] ?? product.family}</WorkTag>
        <WorkTag $tone="neutral">{PRODUCTS_COPY.version(current.version)}</WorkTag>
        <WorkTag $tone={current.route === "AUTO_ELIGIBLE" ? "green" : "blue"}>
          {current.route === "AUTO_ELIGIBLE" ? PRODUCTS_COPY.auto : PRODUCTS_COPY.manual}
        </WorkTag>
        {!current.active && <WorkTag $tone="red">{PRODUCTS_COPY.inactive}</WorkTag>}
      </Top>
      <Name>{current.name}</Name>
      <Description>{current.description}</Description>
      <Specs>
        <Spec>
          <dt>{PRODUCTS_COPY.range}</dt>
          <dd>
            {formatRubles(current.minAmount)} – {formatRubles(current.maxAmount)}
          </dd>
        </Spec>
        <Spec>
          <dt>{PRODUCTS_COPY.rate}</dt>
          <dd>{current.annualRate}% годовых</dd>
        </Spec>
        <Spec>
          <dt>{PRODUCTS_COPY.terms}</dt>
          <dd>
            {current.terms
              .map((term) => formatMonths(term).replace(/\s?(месяц\S*)/, " мес."))
              .join(", ")}
          </dd>
        </Spec>
      </Specs>
      <Buttons>
        {canEdit && <WorkButton onClick={onEdit}>{PRODUCTS_COPY.create}</WorkButton>}
        <WorkButton $kind="ghost" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {open ? PRODUCTS_COPY.hideHistory : `${PRODUCTS_COPY.history} · ${product.versionCount}`}
        </WorkButton>
      </Buttons>
      {open && <VersionHistory id={product.id} />}
    </WorkCard>
  );
}

export function BankProductsPage() {
  const { user } = useSession();
  const query = useStaffProducts();
  const [editing, setEditing] = useState<IStaffProduct | null>(null);
  const canEdit = Boolean(user?.canManagePolicy);

  return (
    <Page>
      <Head>
        <Title>{PRODUCTS_COPY.title}</Title>
        <Lead>{PRODUCTS_COPY.lead}</Lead>
        {!canEdit && <Muted>{PRODUCTS_COPY.readOnly}</Muted>}
      </Head>
      {query.isPending && <PageLoader label="Загружаем продукты…" />}
      {query.isError && !query.data && (
        <WorkEmpty
          title={PRODUCTS_COPY.loadError}
          action={
            <WorkButton $kind="ghost" onClick={() => void query.refetch()}>
              {PRODUCTS_COPY.retry}
            </WorkButton>
          }
        />
      )}
      {query.data && (
        <Grid>
          {query.data.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              canEdit={canEdit}
              onEdit={() => setEditing(product)}
            />
          ))}
        </Grid>
      )}
      {editing && <ProductDialog product={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
