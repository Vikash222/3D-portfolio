"use client";

import { useState, type ChangeEvent } from "react";
import Image from "next/image";
import { FileText, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MediaItem, PortfolioData } from "@/lib/portfolio-schema";

interface Props {
  data: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

export function MediaPanel({ data, onChange }: Props) {
  const [kind, setKind] = useState<MediaItem["kind"]>("portrait");
  const [label, setLabel] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", kind);
      if (label.trim()) form.append("label", label.trim());
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const body = (await res.json()) as { item?: MediaItem; error?: string };
      if (!res.ok || !body.item) {
        setMessage(body.error ?? "Upload failed");
        return;
      }
      onChange({ ...data, media: [body.item, ...data.media] });
      setLabel("");
      setMessage(`Uploaded ${body.item.label}`);
    } catch {
      setMessage("Upload error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Upload New Image or Resume PDF</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Asset Type</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as MediaItem["kind"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="portrait">Portrait / Logo Photo</SelectItem>
                <SelectItem value="project">Project Thumbnail</SelectItem>
                <SelectItem value="document">Resume / PDF Document</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="media-label">Asset Label (optional)</Label>
            <Input
              id="media-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Studio Blazer Portrait"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="media-file">Choose File (PNG, JPG, WEBP, PDF)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="media-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf"
                onChange={handleUpload}
                disabled={uploading}
              />
              <Upload className="h-4 w-4 shrink-0 text-primary" />
            </div>
          </div>
        </CardContent>
        {message && (
          <CardFooter className="pt-0 text-xs text-primary">{message}</CardFooter>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.media.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <div className="flex aspect-[4/3] items-center justify-center bg-black/80 p-2">
              {item.kind === "document" ? (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <FileText className="h-10 w-10 text-primary" />
                  <span className="font-mono text-xs">{item.url}</span>
                </div>
              ) : (
                <Image
                  src={item.url}
                  alt={item.label}
                  width={480}
                  height={360}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
            <CardContent className="space-y-2 pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{item.label}</p>
                <Badge variant="outline" className="font-mono text-[10px] uppercase">
                  {item.kind}
                </Badge>
              </div>
              <p className="truncate font-mono text-[11px] text-muted-foreground">{item.url}</p>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-1.5 pt-0">
              {item.kind !== "document" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onChange({ ...data, profile: { ...data.profile, logoUrl: item.url } })}
                  >
                    Logo
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onChange({ ...data, profile: { ...data.profile, heroPortrait: item.url } })}
                  >
                    Hero
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onChange({ ...data, profile: { ...data.profile, aboutPortrait: item.url } })}
                  >
                    About
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onChange({ ...data, profile: { ...data.profile, contactPortrait: item.url } })}
                  >
                    Contact
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onChange({ ...data, profile: { ...data.profile, resumeUrl: item.url } })}
                >
                  Set Active Resume
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="ml-auto"
                onClick={() => onChange({ ...data, media: data.media.filter((m) => m.id !== item.id) })}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
