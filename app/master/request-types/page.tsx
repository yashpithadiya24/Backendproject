"use client";

import { useEffect, useMemo, useState } from "react";
import MasterCrudPage from "@/components/master-crud-page";
import { fetchList } from "@/lib/api";
import type { ServiceType } from "@/lib/types";

export default function ServiceRequestTypeMasterPage() {
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);

  useEffect(() => {
    fetchList<ServiceType>("/service-types")
      .then(setServiceTypes)
      .catch(() => setServiceTypes([]));
  }, []);

  const options = useMemo(
    () =>
      serviceTypes.map((serviceType) => ({
        label: serviceType.name,
        value: serviceType.id,
      })),
    [serviceTypes],
  );

  return (
    <MasterCrudPage
      title="Service Request Type Master"
      entityLabel="Request Type"
      endpoint="/request-types"
      fields={[
        { name: "name", label: "Request Type Name", type: "text", required: true },
        {
          name: "description",
          label: "Description",
          type: "text",
          required: true,
        },
        {
          name: "serviceTypeId",
          label: "Service Type",
          type: "select",
          required: true,
          options,
        },
      ]}
      columns={[
        { key: "name", label: "Request Type Name" },
        { key: "description", label: "Description" },
        { key: "serviceTypeId", label: "Service Type" },
      ]}
    />
  );
}
