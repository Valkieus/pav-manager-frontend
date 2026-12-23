import { useAuth } from "../contexts/AuthContext";
import { SupServices } from "./administration/supervision/SupServices";

// Supervision PAV (état des sites 24/7) : Super Admin et membres du groupe « Supervision — Services 24/7 ».
export default function Supervision() {
  const { user, isSuperAdmin } = useAuth();
  const allowed = isSuperAdmin() || (user?.module_permissions || []).includes("supervision.services");
  if (!allowed) return <p className="p-6 text-sm text-muted-foreground">Accès réservé aux Super Admin et au groupe « Supervision — Services 24/7 ».</p>;
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6" data-testid="supervision-page">
      <h1 className="text-2xl font-semibold">Supervision</h1>
      <SupServices />
    </div>
  );
}
