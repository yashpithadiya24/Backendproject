"use client";

import { useEffect, useMemo, useState } from "react";
import MasterCrudPage from "@/components/master-crud-page";
import { fetchList } from "@/lib/api";
import type { Department } from "@/lib/types";

export default function ServiceDepartmentPersonMasterPage() {
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    fetchList<Department>("/departments")
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  const departmentOptions = useMemo(
    () =>
      departments.map((department) => ({
        label: department.name,
        value: department.id,
      })),
    [departments],
  );

  return (
    <MasterCrudPage
      title="Service Department Person Master"
      entityLabel="Department Person"
      endpoint="/persons"
      fields={[
        { name: "name", label: "Person Name", type: "text", required: true },
        { name: "email", label: "Email", type: "text", required: true },
        {
          name: "departmentId",
          label: "Department",
          type: "select",
          required: true,
          options: departmentOptions,
        },
        {
          name: "role",
          label: "Role",
          type: "select",
          required: true,
          options: [
            { label: "Technician", value: "Technician" },
            { label: "HOD", value: "HOD" },
          ],
        },
      ]}
      columns={[
        { key: "name", label: "Person Name" },
        { key: "email", label: "Email" },
        { key: "departmentId", label: "Department" },
        { key: "role", label: "Role" },
      ]}
    />
  );
}
