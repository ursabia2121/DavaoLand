import { useEffect, useMemo, useState } from "react";
import { ClientsCRUDTable } from "./ClientsCRUDTable";

const CLIENTS_ENDPOINT = "http://localhost/restate/client/src/ui/admin/AddClients/GetClients.php?type=Rent";

type DbClientRow = {
  id: number | string;
  OwnersFName: string;
  OwnersLName: string;
  OwnersContact: string | null;
  OwnersEmail: string;
  TypeClient: string;
  FullAddress: string | null;
  LotPrice: string | number | null;
  LastActivity: string | null;
};

type ClientListItem = {
  id: string;
  name: string;
  contact: string;
  email: string;
  typeClient: "Sale" | "Rent";
  interest: string;
  lotPrice: string;
  lastActivity: string;
};

export function RentClients() {
  const [clients, setClients] = useState<ClientListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      // This page is now backed by the shared ClientsCRUDTable component.
      // Keep this legacy code as a no-op to avoid extra network calls.
      setClients([]);
      setIsLoading(false);
      setError("");
      return;
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalClients = useMemo(() => clients.length, [clients]);

  return (
    <ClientsCRUDTable type="Rent" title="Rent Clients" />
  );
}

function initialsFor(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function EyeOutlineIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

