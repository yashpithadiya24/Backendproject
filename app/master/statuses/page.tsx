"use client";

import MasterCrudPage from "@/components/master-crud-page";

export default function ServiceRequestStatusMasterPage() {
  return (
    <MasterCrudPage
      title="Service Request Status Master"
      entityLabel="Status"
      endpoint="/statuses"
      fields={[
        { name: "name", label: "Status Name", type: "text", required: true },
      ]}
      columns={[{ key: "name", label: "Status Name" }]}
    />
  );
}
