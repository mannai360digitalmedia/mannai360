import { request, upload } from "../../services/api";
let snapshot = null;
export async function bootstrap() {
  snapshot = await request("/erp/bootstrap");
  return snapshot;
}
export async function getData() {
  return (await bootstrap()).data;
}
export async function getSession() {
  const { user, permissions } = await bootstrap();
  return { user, permissions, users: [] };
}
async function mutate(action, { collection, record, id, args = [] } = {}) {
  const expectedVersion =
    record?._version ??
    snapshot?.data?.[collection]?.find((r) => r.id === id)?._version;
  const response = await request("/erp/mutate", {
    method: "POST",
    body: {
      action,
      collection,
      record,
      id,
      args,
      expectedVersion,
      requestId: crypto.randomUUID(),
    },
  });
  return response.result;
}
export const saveRecord = (collection, record) =>
  mutate("saveRecord", { collection, record });
export const deleteRecord = (collection, id) =>
  mutate("deleteRecord", { collection, id });
export const saveCompany = (company) =>
  mutate("saveCompany", { args: [company] });
export const savePermissions = (permissions) =>
  mutate("savePermissions", { args: [permissions] });
export const reviewRequest = (collection, id, status) =>
  mutate("reviewRequest", { args: [collection, id, status] });
export const checkAttendance = (employeeId, action) =>
  mutate("checkAttendance", { args: [employeeId, action] });
export const runPayroll = (month) => mutate("runPayroll", { args: [month] });
export const markPayrollPaid = (id) =>
  mutate("markPayrollPaid", { args: [id] });
export const addTaskComment = (id, text) =>
  mutate("addTaskComment", { args: [id, text] });
export const addFollowUp = (id, values) =>
  mutate("addFollowUp", { args: [id, values] });
export const convertLead = (id) => mutate("convertLead", { args: [id] });
export const convertQuotation = (id) =>
  mutate("convertQuotation", { args: [id] });
export const recordPayment = (id, values) =>
  mutate("recordPayment", { args: [id, values] });
export const mockEmailInvoice = (id) =>
  mutate("mockEmailInvoice", { args: [id] });
export const runRecurring = () => mutate("runRecurring");
export const onboardClient = (id, step, values) =>
  mutate("onboardClient", { args: [id, step, values] });
export const uploadImage = (file, scope = "expense") => upload(file, scope);
