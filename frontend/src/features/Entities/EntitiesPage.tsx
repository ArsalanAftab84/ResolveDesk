/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  MessageSquare,
  Plus,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import type { Company, Department, UserRole } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import { organizationsApi } from "./EntitiesAPI";

export function EntitiesPage() {
  const { user } = useAuth();
  const canManage = user?.role === "super_admin" || user?.role === "it_lead";

  const [entities, setEntities] = useState<Company[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState<string>("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [showAddEntityModal, setShowAddEntityModal] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);

  // Add Entity form state
  const [entityName, setEntityName] = useState("");
  const [entityCode, setEntityCode] = useState("");
  const [entityDomain, setEntityDomain] = useState("");
  const [l1Mins, setL1Mins] = useState(15);
  const [l2Mins, setL2Mins] = useState(30);

  // Inline Department form
  const [deptName, setDeptName] = useState("");

  // Provision User form state
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("Password123!");
  const [userRole, setUserRole] = useState<UserRole>("employee");
  const [userDeptId, setUserDeptId] = useState<string>("");
  const [userWhatsapp, setUserWhatsapp] = useState("");

  async function loadEntities() {
    setLoading(true);
    try {
      const list = await organizationsApi.listCompanies();
      setEntities(list);
      if (list.length > 0 && !selectedEntityId) {
        setSelectedEntityId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadDepartments(entityId: string) {
    if (!entityId) return;
    const list = await organizationsApi.listDepartments(entityId);
    setDepartments(list);
  }

  useEffect(() => {
    loadEntities();
  }, []);

  useEffect(() => {
    if (selectedEntityId) {
      loadDepartments(selectedEntityId);
      setUserDeptId("");
    }
  }, [selectedEntityId]);

  const filteredEntities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entities;
    return entities.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q) ||
        (e.email_domain || "").toLowerCase().includes(q)
    );
  }, [entities, search]);

  const selectedEntity = entities.find((e) => e.id === selectedEntityId);
  const isNewUserGlobal = userRole === "super_admin" || userRole === "it_lead";

  function clearAlerts() {
    setNotice(null);
    setError(null);
  }

  async function handleCreateEntity(e: FormEvent) {
    e.preventDefault();
    clearAlerts();
    try {
      const created = await organizationsApi.createCompany({
        name: entityName.trim(),
        code: entityCode.trim().toUpperCase(),
        email_domain: entityDomain.trim() || undefined,
        sla_l1_minutes: Number(l1Mins),
        sla_l2_minutes: Number(l2Mins),
      });
      setEntityName("");
      setEntityCode("");
      setEntityDomain("");
      setL1Mins(15);
      setL2Mins(30);
      setShowAddEntityModal(false);
      setNotice(`Entity "${created.name}" (${created.code}) created.`);
      await loadEntities();
      setSelectedEntityId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create entity.");
    }
  }

  async function handleCreateDepartment(e: FormEvent) {
    e.preventDefault();
    if (!selectedEntityId || !deptName.trim()) return;
    clearAlerts();
    try {
      const created = await organizationsApi.createDepartment(
        selectedEntityId,
        deptName.trim()
      );
      setDeptName("");
      setNotice(
        `Department "${created.name}" added to ${selectedEntity?.name}.`
      );
      await loadDepartments(selectedEntityId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create department."
      );
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    clearAlerts();
    try {
      const created = await organizationsApi.createUser({
        full_name: userName.trim(),
        email: userEmail.trim(),
        password: userPassword,
        role: userRole,
        company_id: isNewUserGlobal ? null : selectedEntityId || null,
        department_id: isNewUserGlobal ? null : userDeptId || null,
        whatsapp_number: userWhatsapp.trim() || null,
      });
      setUserName("");
      setUserEmail("");
      setUserWhatsapp("");
      setShowAddUserModal(false);
      setNotice(
        `Account for "${created.full_name}" (${created.role}) created successfully.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      {/* Bold Brand Header Banner (#012840 + #F15A3B Action CTA) */}
      <div className="relative overflow-hidden rounded-2xl bg-[#012840] p-6 text-[#FFFFFF] shadow-md">
        <div className="absolute inset-y-0 left-0 w-2 bg-[#F15A3B]" />
        <div className="flex flex-wrap items-center justify-between gap-4 pl-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#F15A3B]">
              Multi-Entity Directory
            </div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Entities, Departments & Users
            </h1>
            <p className="mt-1 text-sm text-white/70">
              {canManage
                ? "Select any entity below to inspect its SLA configuration, manage departments, or provision accounts."
                : "View your assigned entity's SLA settings and departments."}
            </p>
          </div>

          {canManage && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setShowAddUserModal(true)}
                className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] transition hover:bg-white/20"
              >
                <UserPlus className="h-4 w-4 text-[#F15A3B]" />
                Provision User
              </button>
              <button
                onClick={() => setShowAddEntityModal(true)}
                className="flex items-center gap-2 rounded-xl bg-[#F15A3B] px-4 py-2.5 text-xs font-bold text-[#FFFFFF] shadow-sm transition hover:bg-[#d94b2d]"
              >
                <Plus className="h-4 w-4" />
                Add New Entity
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Clean 2-Column Master / Detail Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Entity Selector List */}
        <div className="overflow-hidden rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] shadow-sm lg:col-span-4">
          <div className="border-b border-[#012840]/10 bg-[#012840]/5 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold text-[#012840]">
                <Building2 className="h-4 w-4 text-[#F15A3B]" />
                All Entities
              </span>
              <span className="rounded-full bg-[#012840] px-2.5 py-0.5 text-[11px] font-bold text-[#FFFFFF]">
                {entities.length}
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#012840]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter entities by name or code..."
                className="w-full rounded-lg border border-[#012840]/15 bg-[#FFFFFF] py-2 pl-8 pr-3 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
              />
            </div>
          </div>

          <div className="max-h-135 space-y-2 overflow-y-auto p-3">
            {loading ? (
              <div className="py-8 text-center text-xs text-[#012840]/60">
                Loading entities...
              </div>
            ) : filteredEntities.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#012840]/60">
                No matching entities found.
              </div>
            ) : (
              filteredEntities.map((entity) => {
                const isSelected = entity.id === selectedEntityId;
                return (
                  <button
                    key={entity.id}
                    onClick={() => setSelectedEntityId(entity.id)}
                    className={`relative flex w-full items-center justify-between overflow-hidden rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[#012840] bg-[#012840] text-[#FFFFFF] shadow-sm"
                        : "border-[#012840]/10 bg-[#FFFFFF] text-[#012840] hover:border-[#F15A3B] hover:bg-[#F15A3B]/5"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute inset-y-0 left-0 w-1.5 bg-[#F15A3B]" />
                    )}
                    <div className={isSelected ? "pl-1.5" : ""}>
                      <div className="text-sm font-bold">{entity.name}</div>
                      <div
                        className={`mt-0.5 text-[11px] ${
                          isSelected ? "text-white/70" : "text-[#012840]/55"
                        }`}
                      >
                        {entity.email_domain || "No domain configured"}
                      </div>
                    </div>
                    <span
                      className={`rounded-md px-2 py-1 text-[10px] font-extrabold ${
                        isSelected
                          ? "bg-[#F15A3B] text-[#FFFFFF]"
                          : "bg-[#012840]/10 text-[#012840]"
                      }`}
                    >
                      {entity.code}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Dedicated Selected Entity Details View */}
        <div className="space-y-6 lg:col-span-8">
          {!selectedEntity ? (
            <div className="flex h-full min-h-75 items-center justify-center rounded-2xl border border-dashed border-[#012840]/20 bg-[#FFFFFF] p-10 text-sm text-[#012840]/60">
              Select an entity on the left to view its details.
            </div>
          ) : (
            <>
              {/* Entity Overview Card */}
              <div className="overflow-hidden rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#012840]/10 bg-[#012840]/5 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F15A3B] text-sm font-extrabold text-[#FFFFFF]">
                      {selectedEntity.code.slice(0, 3)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-extrabold text-[#012840]">
                          {selectedEntity.name}
                        </h2>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                          {selectedEntity.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-3 text-xs text-[#012840]/65">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3.5 w-3.5 text-[#F15A3B]" />
                          {selectedEntity.email_domain || "No domain set"}
                        </span>
                        <span>•</span>
                        <span>
                          Ticket Prefix:{" "}
                          <strong className="text-[#012840]">
                            RD-{selectedEntity.code}-XXXX
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {canManage && (
                    <button
                      onClick={() => setShowAddUserModal(true)}
                      className="flex items-center gap-1.5 rounded-lg bg-[#012840] px-3.5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#012840]/90"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#F15A3B]" />
                      Add User to {selectedEntity.code}
                    </button>
                  )}
                </div>

                {/* SLA Configuration Highlight Tiles */}
                <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#F15A3B]/30 bg-[#F15A3B]/10 p-4">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#F15A3B]">
                      <span>L1 Email Escalation SLA</span>
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-[#012840]">
                      {selectedEntity.sla_l1_minutes} minutes
                    </div>
                    <p className="mt-1 text-xs text-[#012840]/65">
                      Triggers automatic email alert to assigned support & IT
                      Lead if unaccepted.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#012840] p-4 text-[#FFFFFF]">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-[#F15A3B]">
                      <span>L2 WhatsApp Escalation SLA</span>
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-[#FFFFFF]">
                      {selectedEntity.sla_l2_minutes} minutes
                    </div>
                    <p className="mt-1 text-xs text-white/70">
                      Triggers urgent WhatsApp alert to Global IT Leads for
                      immediate reassignment.
                    </p>
                  </div>
                </div>
              </div>

              {/* Departments Section for Selected Entity */}
              <div className="rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#012840]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#F15A3B]" />
                    <h3 className="text-base font-bold text-[#012840]">
                      Departments in {selectedEntity.name} ({departments.length})
                    </h3>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {departments.length === 0 ? (
                    <span className="text-xs text-[#012840]/55">
                      No departments configured for this entity yet.
                    </span>
                  ) : (
                    departments.map((d) => (
                      <span
                        key={d.id}
                        className="rounded-lg border border-[#012840]/15 bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#012840]"
                      >
                        {d.name}
                      </span>
                    ))
                  )}
                </div>

                {canManage && (
                  <form
                    onSubmit={handleCreateDepartment}
                    className="mt-5 flex flex-wrap gap-2 border-t border-[#012840]/10 pt-4"
                  >
                    <input
                      required
                      value={deptName}
                      onChange={(e) => setDeptName(e.target.value)}
                      placeholder={`Add a department to ${selectedEntity.name} (e.g., Finance, HR, Operations)`}
                      className="min-w-55 flex-1 rounded-xl border border-[#012840]/20 px-3.5 py-2.5 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#F15A3B] px-5 py-2.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
                    >
                      + Add Department
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal 1: Add New Entity */}
      {showAddEntityModal && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#012840]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-[#FFFFFF] shadow-2xl">
            <div className="flex items-center justify-between bg-[#012840] px-6 py-4 text-[#FFFFFF]">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#F15A3B]" />
                <h3 className="text-sm font-bold">Add New Entity</h3>
              </div>
              <button
                onClick={() => setShowAddEntityModal(false)}
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-[#FFFFFF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEntity} className="space-y-4 p-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Entity Name *
                  </label>
                  <input
                    required
                    value={entityName}
                    onChange={(e) => setEntityName(e.target.value)}
                    placeholder="e.g., Company Gamma"
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Code *
                  </label>
                  <input
                    required
                    maxLength={20}
                    value={entityCode}
                    onChange={(e) => setEntityCode(e.target.value)}
                    placeholder="GAMMA"
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm uppercase text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                  Email Domain (Optional)
                </label>
                <input
                  value={entityDomain}
                  onChange={(e) => setEntityDomain(e.target.value)}
                  placeholder="e.g., gamma.com"
                  className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    L1 Email SLA (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={l1Mins}
                    onChange={(e) => setL1Mins(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    L2 WhatsApp SLA (min)
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={l2Mins}
                    onChange={(e) => setL2Mins(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEntityModal(false)}
                  className="rounded-xl border border-[#012840]/20 px-4 py-2 text-xs font-bold text-[#012840]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#F15A3B] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
                >
                  Create Entity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Provision User Account */}
      {showAddUserModal && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#012840]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-[#FFFFFF] shadow-2xl">
            <div className="flex items-center justify-between bg-[#012840] px-6 py-4 text-[#FFFFFF]">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#F15A3B]" />
                <h3 className="text-sm font-bold">
                  Provision User{" "}
                  {!isNewUserGlobal && selectedEntity
                    ? `— ${selectedEntity.name}`
                    : "(Global Role)"}
                </h3>
              </div>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-[#FFFFFF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Full Name *
                  </label>
                  <input
                    required
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="e.g., Sarah Ahmed"
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Work Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="sarah@company.com"
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Role *
                  </label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#012840]"
                  >
                    <option value="employee">Employee</option>
                    <option value="it_support">IT Support</option>
                    <option value="it_lead">IT Lead (Global)</option>
                    <option value="super_admin">Super Admin (Global)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    Temporary Password *
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                    WhatsApp Number
                  </label>
                  <input
                    value={userWhatsapp}
                    onChange={(e) => setUserWhatsapp(e.target.value)}
                    placeholder="+923001234567"
                    className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                </div>

                {!isNewUserGlobal && (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                      Department (Optional)
                    </label>
                    <select
                      value={userDeptId}
                      onChange={(e) => setUserDeptId(e.target.value)}
                      className="w-full rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2 text-sm text-[#012840]"
                    >
                      <option value="">None</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="rounded-xl border border-[#012840]/20 px-4 py-2 text-xs font-bold text-[#012840]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#F15A3B] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}