"use client";

import MasterCrudPage from "@/components/master-crud-page";

export default function ServiceTypeMasterPage() {
  return (
    <MasterCrudPage
      title="Service Type Master"
      entityLabel="Service Type"
      endpoint="/service-types"
      fields={[
        { name: "name", label: "Service Type Name", type: "text", required: true },
      ]}
      columns={[{ key: "name", label: "Service Type Name" }]}
    />
  );
}
