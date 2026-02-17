export type UserRole = "Technician" | "HOD";
export type Priority = "Low" | "Medium" | "High" | "Critical";

export interface Status {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
}

export interface DepartmentPerson {
  id: number;
  name: string;
  email: string;
  departmentId: number;
  role: UserRole;
}

export interface ServiceType {
  id: number;
  name: string;
}

export interface ServiceRequestType {
  id: number;
  name: string;
  description: string;
  serviceTypeId: number;
}

export interface RequestTypePersonMapping {
  id: number;
  requestTypeId: number;
  personId: number;
  escalationLevel: number;
}

export interface RequestReply {
  id: number;
  authorRole: "Requestor" | "Technician" | "HOD";
  authorName: string;
  message: string;
  createdAt: string;
}

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  requesterName: string;
  departmentId: number;
  requestTypeId: number;
  statusId: number;
  assignedPersonId: number | null;
  priority: Priority;
  approvedByHod: boolean;
  replies: RequestReply[];
  createdAt: string;
  updatedAt: string;
}
