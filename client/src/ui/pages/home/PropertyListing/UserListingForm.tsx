import { FormEvent, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { phpUiUrl } from "../../../lib/phpUiBase";
import { clearUser, getStoredUser } from "../UserRegister/userAuth";
import { imageUrlFromStoredListing } from "../../../lib/saleListingShared";
import { parseLatLngString, PropertyLocationMap } from "./PropertyLocationMap";

const SAVE_LISTING_ENDPOINT = phpUiUrl("/admin/AddClients/AllClients.php");
const UPDATE_LISTING_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/UpdateMyPropertyListing.php");
const LOAD_LISTING_ENDPOINT_BASE = phpUiUrl("/pages/home/PropertyListing/GetMyListingDetails.php");
const USER_SETTINGS_ENDPOINT = phpUiUrl("/pages/home/UserRegister/api/user_settings.php");
const MY_LISTINGS_QUOTA_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/GetMyPropertyListings.php");

const typeClientOptions = ["", "Sale", "Rent"] as const;
const propertyTypeOptions = ["", "Lot/Land", "Apartment", "Condominium", "House and lot", "Boarding House"] as const;
const lotSizeUnits = ["", "Square Kilometre", "Square Metre", "Square Mile", "Hectare", "Acre"] as const;
const propertyPaperStatuses = ["", "Complete Papers", "Incomplete Papers", "No Available Documents"] as const;
const imageFieldConfigs = [
  { key: "FeaturedImage", label: "Featured Image" },
  { key: "Gallery1", label: "Gallery 1" },
  { key: "Gallery2", label: "Gallery 2" },
  { key: "Gallery3", label: "Gallery 3" },
  { key: "Gallery4", label: "Gallery 4" },
  { key: "Gallery5", label: "Gallery 5" },
  { key: "Gallery6", label: "Gallery 6" },
] as const;

type ImageFieldKey = (typeof imageFieldConfigs)[number]["key"];

type FormFieldErrorKey = keyof ListingFormState | "FeaturedImage" | "GpsLocation";

type ListingFormState = {
  OwnersFName: string;
  OwnersLName: string;
  OwnersContact: string;
  OwnersEmail: string;
  TypeClient: string;
  Bedroom: string;
  CR: string;
  LotSize: string;
  LotSizeUnit: string;
  PropertyType: string;
  Purok: string;
  Baranggay: string;
  City: string;
  ZipCode: string;
  Province: string;
  FullAddress: string;
  GpsLocation: string;
  LotPrice: string;
  LotPapers: string;
  AvailableUnits: string;
  MaxPerson: string;
  Purpose: string;
  Features1: string;
  Features2: string;
  Features3: string;
  Features4: string;
  Features5: string;
  Features6: string;
  Features7: string;
  Features8: string;
};

const initialFormState: ListingFormState = {
  OwnersFName: "",
  OwnersLName: "",
  OwnersContact: "",
  OwnersEmail: "",
  TypeClient: "",
  Bedroom: "",
  CR: "",
  LotSize: "",
  LotSizeUnit: "",
  PropertyType: "",
  Purok: "",
  Baranggay: "",
  City: "",
  ZipCode: "",
  Province: "",
  FullAddress: "",
  GpsLocation: "",
  LotPrice: "",
  LotPapers: "",
  AvailableUnits: "1",
  MaxPerson: "1",
  Purpose: "",
  Features1: "",
  Features2: "",
  Features3: "",
  Features4: "",
  Features5: "",
  Features6: "",
  Features7: "",
  Features8: "",
};

function stringFromRecord(row: Record<string, unknown>, key: string): string {
  const v = row[key];
  if (v === null || v === undefined) return "";
  return String(v);
}

export function UserListingForm() {
  const navigate = useNavigate();
  const params = useParams<{ kind?: string; type?: string; id?: string }>();
  const isEdit = Boolean(params.type && params.id);
  const editType = (params.type === "Rent" ? "Rent" : "Sale") as "Sale" | "Rent";
  const editId = params.id ?? "";
  const createKind =
    !isEdit && params.kind
      ? params.kind.toLowerCase() === "rent"
        ? "rent"
        : params.kind.toLowerCase() === "sale"
          ? "sale"
          : null
      : null;

  const [form, setForm] = useState<ListingFormState>(initialFormState);
  const [images, setImages] = useState<Partial<Record<ImageFieldKey, File>>>({});
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showApprovalSuccess, setShowApprovalSuccess] = useState(false);
  const [approvalSuccessMessage, setApprovalSuccessMessage] = useState("");
  const [isLoadingListing, setIsLoadingListing] = useState(isEdit);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormFieldErrorKey, string>>>({});
  const fieldRefs = useRef<Partial<Record<FormFieldErrorKey, HTMLElement | null>>>({});

  const [existingImageUrls, setExistingImageUrls] = useState<Partial<Record<ImageFieldKey, string>>>({});
  const [authOwner, setAuthOwner] = useState<{
    firstname: string;
    lastname: string;
    contact: string;
    email: string;
  } | null>(null);

  function setFieldRef(key: FormFieldErrorKey, element: HTMLElement | null) {
    fieldRefs.current[key] = element;
  }

  function focusField(key: FormFieldErrorKey) {
    const element = fieldRefs.current[key];
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    if ("focus" in element && typeof element.focus === "function") {
      element.focus();
    }
  }

  const previews = useMemo(() => {
    const next: Partial<Record<ImageFieldKey, string>> = {};
    imageFieldConfigs.forEach(({ key }) => {
      const file = images[key];
      if (file) {
        next[key] = URL.createObjectURL(file);
      }
    });
    return next;
  }, [images]);

  useEffect(() => {
    return () => {
      Object.values(previews).forEach((value) => {
        if (value) URL.revokeObjectURL(value);
      });
    };
  }, [previews]);

  useEffect(() => {
    let cancelled = false;
    const user = getStoredUser();
    if (!user) {
      navigate("/user/login", { replace: true });
      return;
    }
    async function loadOwnerProfile() {
      let contact = "";
      try {
        const res = await fetch(USER_SETTINGS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            id: user.id,
            email: user.email,
            sourceTable: user.sourceTable ?? "user",
          }),
        });
        const raw = await res.text();
        const data = JSON.parse(raw) as { success?: boolean; user?: { contact?: string | null } };
        if (res.ok && data.success && data.user && typeof data.user.contact === "string") {
          contact = data.user.contact.trim();
        }
      } catch {
        // Fall back to local auth payload only.
      }
      if (cancelled) return;
      setAuthOwner({
        firstname: user.firstname,
        lastname: user.lastname,
        contact,
        email: user.email,
      });
    }
    void loadOwnerProfile();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    if (!authOwner) return;
    setForm((prev) => ({
      ...prev,
      OwnersEmail: authOwner.email,
      OwnersFName: authOwner.firstname,
      OwnersLName: authOwner.lastname,
      OwnersContact: authOwner.contact,
    }));
  }, [authOwner]);

  useEffect(() => {
    if (isEdit) return;
    const k = params.kind?.toLowerCase();
    if (k && k !== "sale" && k !== "rent") {
      navigate("/user/listing/new", { replace: true });
    }
  }, [isEdit, params.kind, navigate]);

  useEffect(() => {
    if (isEdit || !createKind) return;
    let cancelled = false;
    async function checkQuota() {
      try {
        const res = await fetch(MY_LISTINGS_QUOTA_ENDPOINT, { credentials: "include" });
        const raw = await res.text();
        const data = JSON.parse(raw) as {
          success?: boolean;
          saleCount?: number;
          rentCount?: number;
          maxSaleListings?: number;
          maxRentListings?: number;
        };
        if (res.status === 401) {
          if (!cancelled) {
            clearUser();
            navigate("/user/login", { replace: true });
          }
          return;
        }
        if (!res.ok || !data.success || cancelled) return;
        const maxS = data.maxSaleListings ?? 2;
        const maxR = data.maxRentListings ?? 2;
        const s = data.saleCount ?? 0;
        const r = data.rentCount ?? 0;
        if (createKind === "sale" && s >= maxS) {
          navigate("/user/listing/new", { replace: true });
          return;
        }
        if (createKind === "rent" && r >= maxR) {
          navigate("/user/listing/new", { replace: true });
        }
      } catch {
        /* ignore */
      }
    }
    void checkQuota();
    return () => {
      cancelled = true;
    };
  }, [isEdit, createKind, navigate]);

  useEffect(() => {
    if (isEdit || !createKind) return;
    setForm((prev) => ({
      ...prev,
      TypeClient: createKind === "rent" ? "Rent" : "Sale",
    }));
  }, [isEdit, createKind]);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;

    async function load() {
      setIsLoadingListing(true);
      setMessage("");
      try {
        const url = `${LOAD_LISTING_ENDPOINT_BASE}?id=${encodeURIComponent(editId)}&type=${encodeURIComponent(editType)}`;
        const res = await fetch(url, { credentials: "include" });
        const raw = await res.text();
        const data = JSON.parse(raw) as { success?: boolean; message?: string; listing?: Record<string, unknown> };
        if (res.status === 401) {
          if (!cancelled) {
            clearUser();
            navigate("/user/login", { replace: true });
          }
          return;
        }
        if (!res.ok || !data.success || !data.listing) {
          throw new Error(data.message ?? "Could not load listing.");
        }
        if (cancelled) return;
        const row = data.listing;
        const tc = stringFromRecord(row, "TypeClient");
        setForm({
          OwnersFName: stringFromRecord(row, "OwnersFName"),
          OwnersLName: stringFromRecord(row, "OwnersLName"),
          OwnersContact: stringFromRecord(row, "OwnersContact"),
          OwnersEmail: stringFromRecord(row, "OwnersEmail"),
          TypeClient: tc === "Rent" ? "Rent" : "Sale",
          Bedroom: stringFromRecord(row, "Bedroom"),
          CR: stringFromRecord(row, "CR"),
          LotSize: stringFromRecord(row, "LotSize"),
          LotSizeUnit: stringFromRecord(row, "LotSizeUnit") || "",
          PropertyType: stringFromRecord(row, "PropertyType"),
          Purok: stringFromRecord(row, "Purok"),
          Baranggay: stringFromRecord(row, "Baranggay"),
          City: stringFromRecord(row, "City"),
          ZipCode: stringFromRecord(row, "ZipCode"),
          Province: stringFromRecord(row, "Province"),
          FullAddress: stringFromRecord(row, "FullAddress"),
          GpsLocation: stringFromRecord(row, "GpsLocation"),
          LotPrice: stringFromRecord(row, "LotPrice"),
          LotPapers: stringFromRecord(row, "LotPapers"),
          AvailableUnits: stringFromRecord(row, "AvailableUnits") || "1",
          MaxPerson: stringFromRecord(row, "MaxPerson") || "1",
          Purpose: stringFromRecord(row, "Purpose"),
          Features1: stringFromRecord(row, "Features1"),
          Features2: stringFromRecord(row, "Features2"),
          Features3: stringFromRecord(row, "Features3"),
          Features4: stringFromRecord(row, "Features4"),
          Features5: stringFromRecord(row, "Features5"),
          Features6: stringFromRecord(row, "Features6"),
          Features7: stringFromRecord(row, "Features7"),
          Features8: stringFromRecord(row, "Features8"),
        });
        const t = editType;
        const urls: Partial<Record<ImageFieldKey, string>> = {};
        imageFieldConfigs.forEach(({ key }) => {
          const stored = stringFromRecord(row, key);
          if (stored) urls[key] = imageUrlFromStoredListing(stored, t);
        });
        setExistingImageUrls(urls);
      } catch (e) {
        if (!cancelled) {
          setIsError(true);
          setMessage(e instanceof Error ? e.message : "Failed to load listing.");
        }
      } finally {
        if (!cancelled) setIsLoadingListing(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [isEdit, editId, editType]);

  function handleTextChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function handleImageChange(key: ImageFieldKey, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setIsError(true);
      setMessage(`${key} must be an image file.`);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setIsError(true);
      setMessage(`${key} must be below 5MB.`);
      return;
    }

    setImages((prev) => ({ ...prev, [key]: file }));
    if (key === "FeaturedImage") {
      setFieldErrors((prev) => ({ ...prev, FeaturedImage: "" }));
    }
    setMessage("");
  }

  function validateForm() {
    const nextErrors: Partial<Record<FormFieldErrorKey, string>> = {};
    const requiredFieldMessages: Array<[keyof ListingFormState, string]> = [
      ["OwnersFName", "Owner first name is required."],
      ["OwnersLName", "Owner last name is required."],
      ["OwnersContact", "Owner contact is required."],
      ["OwnersEmail", "Owner email is required."],
      ["TypeClient", "Please choose sale or rent."],
      ["LotSizeUnit", "Please choose lot size unit."],
      ["Purok", "Purok is required."],
      ["Baranggay", "Baranggay is required."],
      ["City", "City is required."],
      ["ZipCode", "Zip code is required."],
      ["Province", "Province is required."],
      ["LotPrice", "Lot price is required."],
      ["LotPapers", "Please pick the status of your property papers."],
    ];

    requiredFieldMessages.forEach(([key, errorMessage]) => {
      if (!form[key].trim()) nextErrors[key] = errorMessage;
    });

    if (form.TypeClient && !["Sale", "Rent"].includes(form.TypeClient)) {
      nextErrors.TypeClient = "Please choose sale or rent.";
    }
    if (form.LotPapers && !propertyPaperStatuses.includes(form.LotPapers as (typeof propertyPaperStatuses)[number])) {
      nextErrors.LotPapers = "Please pick the status of your property papers.";
    }

    if (form.TypeClient === "Rent") {
      const au = form.AvailableUnits.trim();
      const mp = form.MaxPerson.trim();
      if (!/^\d+$/.test(au) || parseInt(au, 10) < 1) {
        nextErrors.AvailableUnits = "Enter available units (whole number, at least 1).";
      }
      if (!/^\d+$/.test(mp) || parseInt(mp, 10) < 1) {
        nextErrors.MaxPerson = "Enter maximum persons (whole number, at least 1).";
      }
      if (form.Purpose.length > 255) {
        nextErrors.Purpose = "Purpose must be 255 characters or less.";
      }
    }

    if (!parseLatLngString(form.GpsLocation)) {
      nextErrors.GpsLocation = "Search or click the map to set the property GPS coordinates.";
    }

    if (!images.FeaturedImage && !(isEdit && existingImageUrls.FeaturedImage)) {
      nextErrors.FeaturedImage = "Featured image is required.";
    }

    if (form.OwnersEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.OwnersEmail.trim())) {
      nextErrors.OwnersEmail = "Please enter a valid owner email.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    const validationErrors = validateForm();
    setFieldErrors(validationErrors);

    const firstErrorKey = Object.keys(validationErrors)[0] as FormFieldErrorKey | undefined;
    if (firstErrorKey) {
      setIsError(true);
      setMessage(validationErrors[firstErrorKey] ?? "Please fill out all required fields.");
      focusField(firstErrorKey);
      setIsSubmitting(false);
      return;
    }

    const user = getStoredUser();
    if (!user) {
      setIsError(true);
      setMessage("You must be logged in.");
      setIsSubmitting(false);
      return;
    }

    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      payload.append(key, value);
    });
    payload.set("OwnersEmail", authOwner?.email ?? user.email);
    payload.set("OwnersFName", authOwner?.firstname ?? user.firstname);
    payload.set("OwnersLName", authOwner?.lastname ?? user.lastname);
    payload.set("OwnersContact", authOwner?.contact ?? "");
    payload.set("TypeClient", form.TypeClient.trim());

    imageFieldConfigs.forEach(({ key }) => {
      const file = images[key];
      if (file) payload.append(key, file);
    });

    const endpoint = isEdit ? UPDATE_LISTING_ENDPOINT : SAVE_LISTING_ENDPOINT;
    if (!isEdit) {
      payload.append("clientListingSource", "user_dashboard");
    } else {
      payload.append("listingId", editId);
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: payload,
        credentials: "include",
      });
      const raw = await response.text();
      let data: { success?: boolean; message?: string; error?: string; field?: string; pendingApproval?: boolean };

      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error(`Server returned invalid JSON: ${raw.slice(0, 180)}`);
      }

      if (!response.ok || !data.success) {
        const backendMessage = data.error || data.message || "Failed to save listing.";
        if (data.field) {
          setFieldErrors((prev) => ({
            ...prev,
            [data.field as FormFieldErrorKey]: backendMessage,
          }));
          focusField(data.field as FormFieldErrorKey);
        }
        throw new Error(backendMessage);
      }

      setIsError(false);
      const isNewSalePending =
        !isEdit && form.TypeClient.trim() === "Sale" && Boolean(data.pendingApproval);
      if (isNewSalePending) {
        setApprovalSuccessMessage(
          data.message ??
            "Your property listing has been submitted successfully and is currently pending admin approval. Please wait for verification. The admin may contact you for confirmation before your property becomes publicly visible.",
        );
        setShowApprovalSuccess(true);
        return;
      }
      setMessage(data.message ?? "Saved successfully.");
      navigate("/property-listings", { replace: true });
    } catch (error) {
      setIsError(true);
      const errorMessage = error instanceof Error ? error.message : "Failed to save listing.";
      setMessage(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingListing) {
    return (
      <main className="min-h-dvh bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 shadow-sm">
          Loading listing…
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-gradient-to-b from-slate-50 via-white to-slate-100 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700/80">My listings</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {isEdit ? "Update property listing" : "Create property listing"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">Provide clean property details for faster buyer and renter engagement.</p>
          </div>
          <Link
            to="/property-listings"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow"
          >
            ← Back to dashboard
          </Link>
        </div>

        <section className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-xl shadow-slate-200/60">
          <form className="space-y-7 p-4 sm:p-7 lg:p-8" onSubmit={handleSubmit}>
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 shadow-sm sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Listing owner</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {form.OwnersFName} {form.OwnersLName}
              </p>
              <p className="text-sm text-slate-600">{form.OwnersEmail}</p>
              <p className="text-sm text-slate-600">
                Contact: {form.OwnersContact || "Not set in profile yet"}
              </p>
              {!form.OwnersContact ? (
                <p className="mt-2 text-xs text-amber-700 sm:text-sm">
                  Add your contact number in <Link to="/user/settings" className="font-semibold underline">User Settings</Link> before creating a listing.
                </p>
              ) : null}
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900">Basic listing info</h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">Start with listing type, pricing, and key property details.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Select
                label="Listing type *"
                name="TypeClient"
                value={form.TypeClient}
                onChange={handleTextChange}
                error={fieldErrors.TypeClient}
                selectRef={(element) => setFieldRef("TypeClient", element)}
                disabled
                required
              >
                {typeClientOptions.map((option) => (
                  <option key={option} value={option}>
                    {option || "Choose Type"}
                  </option>
                ))}
              </Select>
              <p className="text-xs leading-relaxed text-slate-500 md:col-span-2">
                <span className="font-semibold text-slate-700">Sell</span> listings use <span className="font-mono text-[11px]">TypeClient = Sale</span> in{" "}
                <span className="font-semibold">saleclients</span>. <span className="font-semibold text-slate-700">Rent</span> uses{" "}
                <span className="font-mono text-[11px]">TypeClient = Rent</span> in <span className="font-semibold">rentclients</span>.
              </p>

              <Select label="Property type" name="PropertyType" value={form.PropertyType} onChange={handleTextChange}>
                {propertyTypeOptions.map((option) => (
                  <option key={option || "_empty"} value={option}>
                    {option || "Select type (optional)"}
                  </option>
                ))}
              </Select>

              <div className="grid grid-cols-2 gap-2">
                <Input label="Lot Size Value" name="LotSize" value={form.LotSize} onChange={handleTextChange} />
                <Select
                  label="Lot Size Unit *"
                  name="LotSizeUnit"
                  value={form.LotSizeUnit}
                  onChange={handleTextChange}
                  error={fieldErrors.LotSizeUnit}
                  required
                >
                  {lotSizeUnits.map((option) => (
                    <option key={option || "_empty_unit"} value={option}>
                      {option || "Choose Lot Size Unit"}
                    </option>
                  ))}
                </Select>
              </div>

              <Input label="Bedrooms" name="Bedroom" type="number" value={form.Bedroom} onChange={handleTextChange} />
              <Input label="Comfort Rooms (CR)" name="CR" type="number" value={form.CR} onChange={handleTextChange} />
              <Input
                label="Lot Price *"
                name="LotPrice"
                type="number"
                step="any"
                value={form.LotPrice}
                onChange={handleTextChange}
                error={fieldErrors.LotPrice}
                inputRef={(element) => setFieldRef("LotPrice", element)}
              />
              <Select
                label="Status of Property *"
                name="LotPapers"
                value={form.LotPapers}
                onChange={handleTextChange}
                error={fieldErrors.LotPapers}
                selectRef={(element) => setFieldRef("LotPapers", element)}
                required
              >
                {propertyPaperStatuses.map((option) => (
                  <option key={option || "_paper_status"} value={option}>
                    {option || "Select Property Paper Status"}
                  </option>
                ))}
              </Select>

              {form.TypeClient === "Rent" ? (
                <div className="md:col-span-2 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 sm:p-5">
                  <h3 className="text-sm font-bold text-violet-950">Rental details</h3>
                  <p className="mt-1 text-xs text-violet-900/80">Units available, occupancy limit, and optional purpose of the space.</p>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Input
                      label="Available units *"
                      name="AvailableUnits"
                      type="number"
                      min={1}
                      value={form.AvailableUnits}
                      onChange={handleTextChange}
                      error={fieldErrors.AvailableUnits}
                      inputRef={(element) => setFieldRef("AvailableUnits", element)}
                    />
                    <Input
                      label="Max persons *"
                      name="MaxPerson"
                      type="number"
                      min={1}
                      value={form.MaxPerson}
                      onChange={handleTextChange}
                      error={fieldErrors.MaxPerson}
                      inputRef={(element) => setFieldRef("MaxPerson", element)}
                    />
                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">Purpose (optional)</label>
                      <textarea
                        name="Purpose"
                        value={form.Purpose}
                        onChange={handleTextChange}
                        rows={2}
                        maxLength={255}
                        placeholder="e.g. Short-term stay, staff housing, commercial lease"
                        ref={(element) => setFieldRef("Purpose", element)}
                        className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet-600 focus:ring-2 focus:ring-violet-100 ${
                          fieldErrors.Purpose ? "border-red-500" : "border-slate-300"
                        }`}
                      />
                      {fieldErrors.Purpose ? <p className="mt-1 text-xs text-red-600">{fieldErrors.Purpose}</p> : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            </section>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Property address</h2>
              <p className="mt-1 text-xs text-slate-500">Enter the complete mailing location in this order.</p>
              <div className="mt-5 grid max-w-xl gap-4">
                <Input
                  label="Purok *"
                  name="Purok"
                  value={form.Purok}
                  onChange={handleTextChange}
                  error={fieldErrors.Purok}
                  inputRef={(element) => setFieldRef("Purok", element)}
                />
                <Input
                  label="Baranggay *"
                  name="Baranggay"
                  value={form.Baranggay}
                  onChange={handleTextChange}
                  error={fieldErrors.Baranggay}
                  inputRef={(element) => setFieldRef("Baranggay", element)}
                />
                <Input label="City *" name="City" value={form.City} onChange={handleTextChange} error={fieldErrors.City} inputRef={(element) => setFieldRef("City", element)} />
                <Input
                  label="Zip Code *"
                  name="ZipCode"
                  value={form.ZipCode}
                  onChange={handleTextChange}
                  error={fieldErrors.ZipCode}
                  inputRef={(element) => setFieldRef("ZipCode", element)}
                />
                <Input
                  label="Province *"
                  name="Province"
                  value={form.Province}
                  onChange={handleTextChange}
                  error={fieldErrors.Province}
                  inputRef={(element) => setFieldRef("Province", element)}
                />
              </div>
              <div className="mt-5 max-w-xl">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Street / building / full address line (optional)</label>
                <textarea
                  name="FullAddress"
                  value={form.FullAddress}
                  onChange={handleTextChange}
                  rows={2}
                  ref={(element) => setFieldRef("FullAddress", element)}
                  placeholder="e.g. Door 3, Maria Building, Rizal Street"
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-700/50 focus:ring-2 focus:ring-red-100 ${
                    fieldErrors.FullAddress ? "border-red-500" : "border-slate-300"
                  }`}
                />
                {fieldErrors.FullAddress ? <p className="mt-1 text-xs text-red-600">{fieldErrors.FullAddress}</p> : null}
              </div>
            </div>

            <div ref={(element) => setFieldRef("GpsLocation", element)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <PropertyLocationMap
                value={form.GpsLocation}
                onChange={(latLng) => {
                  setForm((prev) => ({ ...prev, GpsLocation: latLng }));
                  setFieldErrors((prev) => ({ ...prev, GpsLocation: "" }));
                }}
                error={fieldErrors.GpsLocation}
              />
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900">Property features</h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">Optional highlights that make your listing stand out.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Input label="Feature 1" name="Features1" value={form.Features1} onChange={handleTextChange} />
              <Input label="Feature 2" name="Features2" value={form.Features2} onChange={handleTextChange} />
              <Input label="Feature 3" name="Features3" value={form.Features3} onChange={handleTextChange} />
              <Input label="Feature 4" name="Features4" value={form.Features4} onChange={handleTextChange} />
              <Input label="Feature 5" name="Features5" value={form.Features5} onChange={handleTextChange} />
              <Input label="Feature 6" name="Features6" value={form.Features6} onChange={handleTextChange} />
              <Input label="Feature 7" name="Features7" value={form.Features7} onChange={handleTextChange} />
              <Input label="Feature 8" name="Features8" value={form.Features8} onChange={handleTextChange} />
            </div>
            </section>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 className="mb-1 text-lg font-bold text-slate-900">Property images</h2>
              <p className="mb-4 text-sm text-slate-500">JPG, PNG, WEBP, or GIF — max 5MB each. {isEdit ? "Leave empty to keep the current image." : null}</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {imageFieldConfigs.map(({ key, label }) => (
                  <div key={key} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      {label}
                      {key === "FeaturedImage" ? " *" : ""}
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => handleImageChange(key, event.target.files)}
                      ref={key === "FeaturedImage" ? (element) => setFieldRef("FeaturedImage", element) : undefined}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 transition file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-white hover:border-slate-300"
                    />
                    {key === "FeaturedImage" && fieldErrors.FeaturedImage ? (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.FeaturedImage}</p>
                    ) : null}
                    {previews[key] ? (
                      <img src={previews[key]} alt={label} className="mt-2 h-28 w-full rounded-lg object-cover" />
                    ) : existingImageUrls[key] ? (
                      <img src={existingImageUrls[key]} alt={label} className="mt-2 h-28 w-full rounded-lg object-cover" />
                    ) : (
                      <div className="mt-2 grid h-28 place-items-center rounded-lg bg-slate-100 text-xs text-slate-500">No image</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {message && !isError ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p> : null}
            {message && isError ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p> : null}

            <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-3 border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-red-800 hover:shadow disabled:opacity-60"
              >
                {isSubmitting ? "Saving…" : isEdit ? "Update listing" : "Create listing"}
              </button>
              <Link
                to="/property-listings"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Cancel
              </Link>
            </div>
          </form>
        </section>
      </div>

      {showApprovalSuccess ? (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approval-success-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden="true">
                <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 id="approval-success-title" className="mt-4 text-xl font-bold text-slate-900">
              Listing submitted
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{approvalSuccessMessage}</p>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
              <li>Status: <span className="font-semibold text-amber-800">Pending admin approval</span></li>
              <li>Your property will not appear on For Sale or featured pages until approved</li>
              <li>An admin may contact you to verify property details</li>
            </ul>
            <button
              type="button"
              onClick={() => navigate("/property-listings", { replace: true })}
              className="mt-6 w-full rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
            >
              Go to my listings
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

type InputProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  error?: string;
  inputRef?: (element: HTMLInputElement | null) => void;
  readOnly?: boolean;
  className?: string;
  min?: number;
  max?: number;
  step?: string;
};

function Input({ label, name, value, onChange, type = "text", error, inputRef, readOnly, className = "", min, max, step }: InputProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        ref={inputRef}
        readOnly={readOnly}
        min={min}
        max={max}
        step={step}
        className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-700/50 focus:ring-2 focus:ring-red-100 ${error ? "border-red-500" : "border-slate-300"} ${className}`}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

type SelectProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  error?: string;
  selectRef?: (element: HTMLSelectElement | null) => void;
  disabled?: boolean;
  required?: boolean;
};

function Select({ label, name, value, onChange, children, error, selectRef, disabled, required }: SelectProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      <select
        name={name}
        value={value}
        onChange={onChange}
        ref={selectRef}
        disabled={disabled}
        required={required}
        className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-red-700/50 focus:ring-2 focus:ring-red-100 ${error ? "border-red-500" : "border-slate-300"} ${disabled ? "cursor-not-allowed bg-slate-50" : "bg-white"}`}
      >
        {children}
      </select>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
