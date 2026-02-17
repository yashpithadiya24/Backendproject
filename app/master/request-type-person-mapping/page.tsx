"use client";

import { useEffect, useMemo, useState } from "react";
import MasterCrudPage from "@/components/master-crud-page";
import { fetchList } from "@/lib/api";
import type { DepartmentPerson, ServiceRequestType } from "@/lib/types";

export default function RequestTypeWisePersonMappingPage() {
  const [requestTypes, setRequestTypes] = useState<ServiceRequestType[]>([]);
  const [persons, setPersons] = useState<DepartmentPerson[]>([]);

  useEffect(() => {
    Promise.all([
      fetchList<ServiceRequestType>("/request-types"),
      fetchList<DepartmentPerson>("/persons"),
    ])
      .then(([requestTypeData, personData]) => {
        setRequestTypes(requestTypeData);
        setPersons(personData);
      })
      .catch(() => {
        setRequestTypes([]);
        setPersons([]);
      });
  }, []);

  const requestTypeOptions = useMemo(
    () =>
      requestTypes.map((requestType) => ({
        label: requestType.name,
        value: requestType.id,
      })),
    [requestTypes],
  );

  const personOptions = useMemo(
    () =>
      persons.map((person) => ({
        label: `${person.name} (${person.role})`,
        value: person.id,
      })),
    [persons],
  );

  return (
    <MasterCrudPage
      title="Service Request Type Wise Person Mapping"
      entityLabel="Mapping"
      endpoint="/request-type-person-mappings"
      fields={[
        {
          name: "requestTypeId",
          label: "Request Type",
          type: "select",
          required: true,
          options: requestTypeOptions,
        },
        {
          name: "personId",
          label: "Responsible Person",
          type: "select",
          required: true,
          options: personOptions,
        },
        {
          name: "escalationLevel",
          label: "Escalation Level",
          type: "number",
          required: true,
        },
      ]}
      columns={[
        { key: "requestTypeId", label: "Request Type" },
        { key: "personId", label: "Responsible Person" },
        { key: "escalationLevel", label: "Escalation Level" },
      ]}
    />
  );
}
