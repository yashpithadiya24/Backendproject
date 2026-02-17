"use client";

import MasterCrudPage from "@/components/master-crud-page";

export default function ServiceDepartmentMasterPage() {
  return (
    <MasterCrudPage
      title="Service Department Master"
      entityLabel="Department"
      endpoint="/departments"
      fields={[
        { name: "name", label: "Department Name", type: "text", required: true },
      ]}
      columns={[{ key: "name", label: "Department Name" }]}
    />
  );
}
