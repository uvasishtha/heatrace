"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function UsageImportForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  async function selectFile(selected: File | null) {
    if (selected && !selected.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setPreview("");
      setMessage("Choose a CSV file.");
      return;
    }
    setFile(selected);
    setPreview(selected ? (await selected.text()).split(/\r?\n/).slice(0, 4).join("\n") : "");
    setMessage(selected && selected.size > MAX_FILE_BYTES ? "CSV must be 5 MB or smaller." : "");
  }
  async function submit() {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) { setMessage("CSV must be 5 MB or smaller."); return; }
    setBusy(true);
    setMessage("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/usage/imports", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Import failed");
      const issueSummary = result.issues
        .slice(0, 3)
        .map((issue: { row: number; message: string }) => `Row ${issue.row}: ${issue.message}`)
        .join("; ");
      const moreIssues = result.issues.length > 3 ? `; and ${result.issues.length - 3} more` : "";
      setMessage(`Stored ${result.accepted} events; skipped ${result.duplicates} duplicates and rejected ${result.issues.length} invalid rows.${issueSummary ? ` ${issueSummary}${moreIssues}` : ""}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }
  return <section className="mt-6 border border-line bg-char p-5">
    <h2 className="font-serif text-2xl italic">Upload usage CSV</h2>
    <p className="mt-2 text-xs text-ash-dim">Required: timestamp, provider, model, prompt_tokens, completion_tokens, cost. Optional: user_id, team, total_tokens. Timestamps must include a timezone; token fields are whole numbers; cost supports up to six decimal places.</p>
    <p className="mt-2 text-xs text-ash-dim">Need a starting file? <a href="/examples/heatrace-synthetic-usage.csv" download className="text-ember hover:text-bone">Download the synthetic sample CSV</a>. It is clearly synthetic. Upload it to a separate workspace so it stays separate from your organization’s imports.</p>
    <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={(event) => { event.preventDefault(); setDragging(false); void selectFile(event.dataTransfer.files[0] ?? null); }} className={`mt-5 border bg-void p-4 ${dragging ? "border-spark" : "border-line-bright"}`}>
      <label htmlFor="usage-csv-file" className="block text-sm font-medium text-bone">Choose a CSV file</label>
      <p className="mt-1 text-xs text-ash-dim">CSV files up to 5 MB</p>
      <input ref={fileInput} id="usage-csv-file" className="mt-3 block w-full cursor-pointer border border-line bg-char text-sm text-bone file:mr-4 file:cursor-pointer file:border-0 file:bg-spark file:px-4 file:py-3 file:text-sm file:font-semibold file:text-void hover:file:bg-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark" type="file" accept=".csv,text/csv" onChange={(event) => { void selectFile(event.target.files?.[0] ?? null); }} />
      {file && <div aria-live="polite" aria-atomic="true" className="mt-3 flex flex-wrap items-center gap-3"><p className="break-all text-sm text-spark">Selected: {file.name} <span className="text-ash">({(file.size / (1024 * 1024)).toFixed(2)} MB)</span></p><button type="button" onClick={() => { setFile(null); setPreview(""); setMessage(""); if (fileInput.current) fileInput.current.value = ""; }} className="shrink-0 text-xs text-ash underline decoration-line underline-offset-4 hover:text-bone">Remove file</button></div>}
    </div>
    {preview && <div className="mt-4"><p className="mb-2 text-xs font-medium uppercase tracking-wider text-ash">File preview · first four lines</p><pre className="max-h-32 overflow-auto border border-line bg-void p-3 text-xs text-ash">{preview}</pre></div>}
    <button type="button" onClick={submit} disabled={!file || busy || file.size > MAX_FILE_BYTES} className="mt-4 flex w-full items-center justify-center border border-ember bg-ember px-4 py-3 text-sm font-semibold text-void transition-colors hover:bg-spark disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-ash sm:w-auto">{busy ? "Importing…" : "Upload and import CSV"}</button>
    {!file && <p className="mt-2 text-xs text-ash-dim">Choose a CSV file above to enable upload.</p>}
    {message && <p role="status" className="mt-3 text-sm text-ash">{message}</p>}
  </section>;
}
