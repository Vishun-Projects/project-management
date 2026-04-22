import { useState, useEffect } from "react";
import { DriveItem } from "@/types/user";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { fetchDriveFolderContents, fetchGraphImage, downloadFile, fetchDriveItemThumbnail, fetchFileBlob } from "@/services/microsoft-graph";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import JSZip from "jszip";
import { Archive, Download, File, Folder, FolderOpen, ImageIcon, LayoutGrid, List, Loader2, ChevronRight, ArrowUpDown, Play, Eye } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { cn } from "@/lib/utils";

interface Props {
  files: DriveItem[];
  userEmail: string;
  isLoading?: boolean;
}

const formatSize = (bytes: number) => {
  if (bytes === 0) return "—";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const formatSafeDate = (dateStr?: string, formatStr: string = "MMM dd, yyyy") => {
  if (!dateStr) return "Unknown date";
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? "Unknown date" : format(d, formatStr);
  } catch (e) {
    return "Unknown date";
  }
};

interface Breadcrumb {
  id: string | null;
  name: string;
}

const isImageFile = (file: DriveItem) => {
  if (!file || !file.name) return false;
  const mimeType = file.file?.mimeType || "";
  return mimeType.includes("image") || !!file.name.match(/\.(png|jpg|jpeg|gif|webp)$/i);
};

const isVideoFile = (file: DriveItem) => {
  if (!file || !file.name) return false;
  const mimeType = file.file?.mimeType || "";
  return mimeType.includes("video") || !!file.name.match(/\.(mp4|mov|webm|avi)$/i);
};

const isDocFile = (file: DriveItem) => {
  if (!file || !file.name) return false;
  const mimeType = file.file?.mimeType || "";
  return mimeType.includes("pdf") || mimeType.includes("word") || mimeType.includes("presentation") || !!file.name.match(/\.(pdf|docx|pptx|xlsx)$/i);
};

// Sub-component for individual file thumbnails
const FileThumbnail = ({ file, userEmail, className }: { file: DriveItem; userEmail: string; className?: string }) => {
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (file.folder) return;
    
    setLoading(true);
    fetchDriveItemThumbnail(userEmail, file.id)
      .then(url => setThumbnail(url))
      .catch(() => setThumbnail(null))
      .finally(() => setLoading(false));
  }, [file.id, userEmail, file.folder]);

  if (file.folder) {
    return (
      <div className={cn("h-full w-full bg-warning/10 flex items-center justify-center", className)}>
        <Folder className="h-2/3 w-2/3 text-warning" fill="currentColor" fillOpacity={0.8} />
      </div>
    );
  }

  if (thumbnail) {
    return <img src={thumbnail} alt={file.name} className={cn("h-full w-full object-cover", className)} />;
  }

  return (
    <div className={cn("h-full w-full bg-muted flex items-center justify-center", className)}>
      {isImageFile(file) ? <ImageIcon className="h-1/2 w-1/2 text-primary/40" /> : isVideoFile(file) ? <Play className="h-1/2 w-1/2 text-primary/40" /> : <File className="h-1/2 w-1/2 text-muted-foreground/40" />}
      {loading && <Loader2 className="h-4 w-4 animate-spin absolute" />}
    </div>
  );
};

// Comprehensive Preview Component
const FilePreviewContent = ({ file, userEmail }: { file: DriveItem; userEmail: string }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(file.downloadUrl || null);

  useEffect(() => {
    if (isImageFile(file) && !previewUrl) {
       fetchDriveItemThumbnail(userEmail, file.id).then(setPreviewUrl);
    }
  }, [file, userEmail, previewUrl]);

  if (isVideoFile(file)) {
    return (
      <div className="w-full aspect-video bg-black rounded overflow-hidden">
        <video 
          src={file.downloadUrl} 
          autoPlay 
          muted 
          loop 
          playsInline
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  if (isImageFile(file)) {
    return (
      <div className="w-full aspect-square bg-muted/20 rounded overflow-hidden flex items-center justify-center">
        {previewUrl ? (
          <img src={previewUrl} alt={file.name} className="w-full h-full object-contain" />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        )}
      </div>
    );
  }

  if (isDocFile(file)) {
    // Attempting to use the webUrl as an embed if possible, or a standard iframe
    const embedUrl = file.webUrl; 
    return (
      <div className="w-full h-[300px] border rounded overflow-hidden bg-white">
        <iframe 
          src={embedUrl} 
          className="w-full h-full" 
          title={file.name}
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    );
  }

  return (
    <div className="w-full p-8 flex flex-col items-center justify-center gap-3 bg-muted/10 rounded border border-dashed">
      <File className="h-12 w-12 text-muted-foreground/40" />
      <span className="text-xs text-muted-foreground font-medium">No Live Preview Available</span>
    </div>
  );
};

const FilesTab = ({ files, userEmail, isLoading }: Props) => {
  console.log(`[FilesTab] Initialized with ${files?.length} items for ${userEmail}`);
  const [currentFiles, setCurrentFiles] = useState<DriveItem[]>(files);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([{ id: null, name: "My files" }]);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [previewImage, setPreviewImage] = useState<DriveItem | null>(null);
  const [previewImageSrc, setPreviewImageSrc] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  // Securely download a file using the direct Drive Item content API
  const handleDownloadResource = async (file: DriveItem) => {
    try {
      // The most reliable way to download a drive item is via its direct ID
      const directUrl = `/users/${userEmail}/drive/items/${file.id}/content`;
      await downloadFile(directUrl, file.name);
    } catch (e: any) {
      console.error("Direct download failed, trying fallback:", e);
      const url = file.downloadUrl || file.webUrl;
      if (url) {
        try {
          await downloadFile(url, file.name);
        } catch (err: any) {
          toast.error(`Download failed: ${err.message}`);
        }
      } else {
        toast.error("File is missing download links.");
      }
    }
  };

  // Securely load an image
  useEffect(() => {
    let active = true;
    if (previewImage) {
      if (previewImage.downloadUrl) {
        setPreviewImageSrc(previewImage.downloadUrl);
        setIsPreviewLoading(false);
      } else {
        setIsPreviewLoading(true);
        fetchDriveItemThumbnail(userEmail, previewImage.id)
          .then((thumbnailUrl) => {
            if (active) {
              if (thumbnailUrl) {
                setPreviewImageSrc(thumbnailUrl);
              } else {
                toast.error("Image preview not available.");
                setPreviewImageSrc(null);
              }
            }
          })
          .catch((e) => {
            if (active) {
              toast.error("Failed to retrieve image securely.");
              setPreviewImageSrc(null);
            }
          })
          .finally(() => {
            if (active) setIsPreviewLoading(false);
          });
      }
    } else {
      setPreviewImageSrc(null);
    }
    
    return () => { active = false; };
  }, [previewImage, userEmail]);

  // Reset if root files change
  useEffect(() => {
    if (breadcrumbs.length === 1 && breadcrumbs[0].id === null) {
      setCurrentFiles(files);
      setSelectedFiles(new Set());
    }
  }, [files, breadcrumbs]);

  const loadFolder = async (folderId: string | null, newBreadcrumbs: Breadcrumb[]) => {
    setIsActionLoading(true);
    try {
      if (folderId === null) {
        setCurrentFiles(files);
      } else {
        const contents = await fetchDriveFolderContents(userEmail, folderId);
        setCurrentFiles(contents);
      }
      setBreadcrumbs(newBreadcrumbs);
      setSelectedFiles(new Set());
    } catch (e: any) {
      toast.error(`Failed to load folder: ${e.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const navigateToFolder = (folder: DriveItem) => {
    const newBreadcrumbs = [...breadcrumbs, { id: folder.id, name: folder.name }];
    loadFolder(folder.id, newBreadcrumbs);
  };

  const navigateToBreadcrumb = (index: number) => {
    if (index === breadcrumbs.length - 1 || isActionLoading) return;
    const newBreadcrumbs = breadcrumbs.slice(0, index + 1);
    loadFolder(newBreadcrumbs[newBreadcrumbs.length - 1].id, newBreadcrumbs);
  };

  const handleFileClick = (file: DriveItem) => {
    if (file.folder) {
      navigateToFolder(file);
    } else if (isImageFile(file)) {
      setPreviewImage(file);
    } else {
      handleDownloadResource(file);
    }
  };

  const handleBulkDownload = () => {
    const filesToDownload = currentFiles.filter((f) => selectedFiles.has(f.id) && !f.folder);
    if (filesToDownload.length === 0) return;
    
    toast.info(`Downloading ${filesToDownload.length} files...`);
    filesToDownload.forEach((f, idx) => {
      setTimeout(() => {
        handleDownloadResource(f);
      }, idx * 600); // sequence downloads to avoid popup blocker
    });
  };

  const handleDownloadAsZip = async () => {
    const itemsToZip = currentFiles.filter((f) => selectedFiles.has(f.id));
    if (itemsToZip.length === 0) return;

    setIsZipping(true);
    const toastId = toast.loading(`Preparing recursive ZIP archive...`);

    try {
      const zip = new JSZip();
      
      // Concurrency control: process in chunks
      const CHUNK_SIZE = 5;
      
      const walkAndZip = async (item: DriveItem, currentZip: JSZip) => {
        if (item.folder) {
          const folderObj = currentZip.folder(item.name);
          if (folderObj) {
            try {
              // Live traversal only (caching removed)
              const children = await fetchDriveFolderContents(userEmail, item.id);

              // Process children in sequential chunks to avoid saturating connections
              for (let i = 0; i < children.length; i += CHUNK_SIZE) {
                const chunk = children.slice(i, i + CHUNK_SIZE);
                await Promise.all(chunk.map(child => walkAndZip(child, folderObj)));
              }
            } catch (err) {
              console.error(`Failed to fetch children for folder ${item.name}:`, err);
            }
          }
        } else {
          try {
            const directUrl = `/users/${userEmail}/drive/items/${item.id}/content`;
            const blob = await fetchFileBlob(directUrl);
            currentZip.file(item.name, blob);
          } catch (err) {
            console.error(`Failed to fetch file ${item.name}:`, err);
            // We could add a text file in the zip explaining the failure
            currentZip.file(`${item.name}_FAILED.txt`, `Download failed for this file.`);
          }
        }
      };

      // Start the recursive walk for all selected items in chunks
      for (let i = 0; i < itemsToZip.length; i += CHUNK_SIZE) {
        const chunk = itemsToZip.slice(i, i + CHUNK_SIZE);
        await Promise.all(chunk.map(item => walkAndZip(item, zip)));
      }

      const content = await zip.generateAsync({ type: "blob" });
      const zipName = itemsToZip.length === 1 ? `${itemsToZip[0].name}.zip` : `enterprise_export_${new Date().getTime()}.zip`;
      
      const url = window.URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = zipName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success("Full recursive ZIP archive generated!", { id: toastId });
    } catch (error: any) {
      console.error("ZIP creation failed:", error);
      toast.error(`ZIP creation failed: ${error.message}`, { id: toastId });
    } finally {
      setIsZipping(false);
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFiles(new Set(currentFiles.map(f => f.id)));
    } else {
      setSelectedFiles(new Set());
    }
  };

  const toggleSelectOne = (fileId: string, checked: boolean) => {
    const next = new Set(selectedFiles);
    if (checked) next.add(fileId);
    else next.delete(fileId);
    setSelectedFiles(next);
  };

  const folderCount = currentFiles.filter(f => f.folder).length;
  const imageCount = currentFiles.filter(isImageFile).length;
  const otherFileCount = currentFiles.length - folderCount - imageCount;
  
  const selectableFilesCount = currentFiles.length;
  const isAllSelected = selectableFilesCount > 0 && selectedFiles.size === selectableFilesCount;

  return (
    <>
      <Card className="border-border shadow-sm bg-card overflow-hidden">
        <div className="bg-card w-full rounded-t-lg">
          {/* Header Toolbar */}
          <div className="flex items-center justify-between border-b border-border/50 px-4 py-2.5 min-h-[50px]">
            <div className="flex items-center gap-2">
              {selectedFiles.size > 0 && (
                <>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={handleBulkDownload}
                    className="h-8 gap-1.5 px-3 text-xs font-medium border-border"
                  >
                    <Download className="h-3.5 w-3.5" /> ({selectedFiles.size})
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={handleDownloadAsZip}
                    disabled={isZipping}
                    className="h-8 gap-1.5 px-3 text-xs font-medium bg-primary hover:bg-primary/90"
                  >
                    {isZipping ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
                    ZIP
                  </Button>
                </>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-md border border-border p-0.5">
                <Button 
                  variant={viewMode === "list" ? "secondary" : "ghost"} 
                  size="icon" 
                  className="h-6 w-6 rounded-sm border-none"
                  onClick={() => setViewMode("list")}
                >
                  <List className="h-3.5 w-3.5" />
                </Button>
                <Button 
                  variant={viewMode === "grid" ? "secondary" : "ghost"} 
                  size="icon" 
                  className="h-6 w-6 rounded-sm border-none"
                  onClick={() => setViewMode("grid")}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* Breadcrumb & Summary Bar */}
          <div className="px-6 py-4 flex items-center justify-between">
            <nav className="flex items-center text-sm font-medium text-foreground overflow-x-auto whitespace-nowrap hide-scroll">
              {breadcrumbs.map((crumb, index) => (
                <div key={crumb.id || "root"} className="flex items-center">
                  {index > 0 && <ChevronRight className="h-4 w-4 mx-2 text-muted-foreground shrink-0" />}
                  <button
                    onClick={() => navigateToBreadcrumb(index)}
                    className={`hover:underline shrink-0 ${index === breadcrumbs.length - 1 ? "text-foreground font-semibold" : "text-muted-foreground"}`}
                  >
                    {crumb.name}
                  </button>
                </div>
              ))}
              {isActionLoading && <Loader2 className="h-3.5 w-3.5 ml-4 animate-spin text-muted-foreground shrink-0" />}
            </nav>
            
            <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0 pl-4 border-l border-border/50 ml-6">
              <span className="flex items-center gap-1"><Folder className="h-3.5 w-3.5" /> {folderCount}</span>
              <span className="flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> {imageCount}</span>
              <span className="flex items-center gap-1"><File className="h-3.5 w-3.5" /> {otherFileCount}</span>
            </div>
          </div>
        </div>

        <CardContent className="p-0 border-t border-border/30">
          {viewMode === "list" ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/20">
                  <TableRow className="hover:bg-transparent border-b border-border/50">
                    <TableHead className="w-12 pl-6">
                      <Checkbox 
                        checked={isAllSelected}
                        onCheckedChange={(c) => toggleSelectAll(!!c)}
                      />
                    </TableHead>
                    <TableHead className="w-[300px] h-10 text-xs font-semibold"><div className="flex items-center gap-1.5">Name <ArrowUpDown className="h-3 w-3" /></div></TableHead>
                    <TableHead className="h-10 text-xs font-semibold"><div className="flex items-center gap-1.5">Modified <ArrowUpDown className="h-3 w-3" /></div></TableHead>
                    <TableHead className="h-10 text-xs font-semibold text-muted-foreground">Modified By</TableHead>
                    <TableHead className="h-10 text-xs font-semibold"><div className="flex items-center gap-1.5">File size <ArrowUpDown className="h-3 w-3" /></div></TableHead>
                    <TableHead className="h-10 text-xs font-semibold text-muted-foreground">Sharing</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentFiles.map((file) => (
                    <TableRow 
                      key={file.id} 
                      className={`cursor-pointer border-b border-border/30 hover:bg-muted/40 transition-colors ${selectedFiles.has(file.id) ? 'bg-muted/30' : ''}`}
                      onClick={() => handleFileClick(file)}
                    >
                      <TableCell className="pl-6 py-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={selectedFiles.has(file.id)}
                          onCheckedChange={(c) => toggleSelectOne(file.id, !!c)}
                        />
                      </TableCell>
                      <TableCell className="font-medium text-sm py-3">
                        <div className="flex items-center gap-3">
                          {file.folder ? (
                            <Folder className="h-5 w-5 text-warning shrink-0" fill="currentColor" fillOpacity={0.2} />
                          ) : isImageFile(file) ? (
                            <ImageIcon className="h-5 w-5 text-blue-400 shrink-0" />
                          ) : (
                            <File className="h-5 w-5 text-muted-foreground shrink-0" />
                          )}
                          <span className={`${file.folder ? 'hover:underline text-foreground' : 'text-foreground'}`}>
                            {file.name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground py-3">
                        {formatSafeDate(file.lastModifiedDateTime, "MMMM dd, yyyy")}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground py-3">
                        Various Users
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground py-3">
                        {file.folder ? `${file.folder.childCount} items` : formatSize(file.size)}
                      </TableCell>
                      <TableCell className="py-3">
                        <span className="text-[11px] text-muted-foreground">Private</span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {currentFiles.length === 0 && !isLoading && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <FolderOpen className="h-10 w-10 opacity-20" />
                          <p>This folder is empty</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-6">
              {currentFiles.map((file) => (
                <HoverCard key={file.id} openDelay={200}>
                  <HoverCardTrigger asChild>
                    <div 
                      className={`group relative border rounded-lg p-0 overflow-hidden hover:bg-muted/40 transition-all flex flex-col items-center justify-center text-center bg-card h-[180px] cursor-pointer shadow-sm hover:shadow-md ${selectedFiles.has(file.id) ? 'border-primary ring-1 ring-primary' : 'border-border'}`}
                      onClick={() => handleFileClick(file)}
                    >
                      <div className="absolute top-2 left-2 z-20" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={selectedFiles.has(file.id)}
                          onCheckedChange={(c) => toggleSelectOne(file.id, !!c)}
                        />
                      </div>

                      {/* Live Thumbnail / Icon */}
                      <div className="w-full flex-1 relative bg-muted/5 min-h-0">
                         <FileThumbnail file={file} userEmail={userEmail} />
                         {!file.folder && (
                           <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <Eye className="text-white h-6 w-6 drop-shadow-md" />
                           </div>
                         )}
                      </div>
                      
                      <div className="w-full p-2.5 bg-card border-t border-border/50">
                        <p className="text-xs font-semibold text-foreground truncate w-full" title={file.name}>{file.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center justify-center gap-1">
                          {file.folder ? (
                            <><span>{file.folder.childCount} items</span></>
                          ) : (
                            <>
                              <span>{formatSize(file.size)}</span>
                              <span>•</span>
                              <span>{formatSafeDate(file.lastModifiedDateTime, "MMM dd")}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </HoverCardTrigger>
                  
                  {!file.folder && (
                    <HoverCardContent className="w-80 p-0 border-none shadow-2xl overflow-hidden bg-popover/95 backdrop-blur-sm z-[100]" side="right" align="start" sideOffset={12}>
                       <div className="p-3 bg-muted/40 border-b border-border flex items-center justify-between">
                          <div className="flex items-center gap-2 max-w-[200px]">
                            {isImageFile(file) ? <ImageIcon className="h-3.5 w-3.5 text-blue-400" /> : isVideoFile(file) ? <Play className="h-3.5 w-3.5 text-red-400" /> : <File className="h-3.5 w-3.5 text-muted-foreground" />}
                            <span className="text-[11px] font-bold truncate">{file.name}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">{formatSize(file.size)}</span>
                       </div>
                       
                       <FilePreviewContent file={file} userEmail={userEmail} />
                       
                       <div className="p-3 bg-card flex flex-col gap-2">
                          <div className="flex items-center justify-between text-[10px]">
                             <span className="text-muted-foreground">Last Modified</span>
                             <span className="font-semibold">{formatSafeDate(file.lastModifiedDateTime)}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-1">
                             <Button size="sm" variant="outline" className="h-7 text-[10px] font-bold uppercase tracking-tight" onClick={(e) => { e.stopPropagation(); handleDownloadResource(file); }}>
                               <Download className="h-3 w-3 mr-1" /> Download
                             </Button>
                             <Button size="sm" variant="secondary" className="h-7 text-[10px] font-bold uppercase tracking-tight" onClick={(e) => { e.stopPropagation(); window.open(file.webUrl, "_blank"); }}>
                               <Archive className="h-3 w-3 mr-1" /> Open Web
                             </Button>
                          </div>
                       </div>
                    </HoverCardContent>
                  )}
                </HoverCard>
              ))}
              {currentFiles.length === 0 && !isLoading && (
                <div className="col-span-full py-12 flex flex-col items-center justify-center text-muted-foreground gap-2">
                  <FolderOpen className="h-10 w-10 opacity-20" />
                  <p>This folder is empty</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-4xl w-full bg-black/95 text-white border-border shadow-2xl overflow-hidden p-0 flex flex-col h-auto max-h-[90vh]">
          <DialogHeader className="p-4 py-3 bg-black/60 border-b border-white/10 shrink-0">
            <DialogTitle className="text-white text-base font-normal pr-8">
              {previewImage?.name}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 flex items-center justify-center p-6 min-h-0 overflow-auto relative">
            {isPreviewLoading ? (
              <div className="flex flex-col items-center justify-center opacity-70 gap-3 py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="text-sm">Loading securely...</span>
              </div>
            ) : previewImageSrc ? (
              <img 
                src={previewImageSrc} 
                alt={previewImage?.name} 
                className="max-w-full max-h-full object-contain mx-auto"
              />
            ) : (
              <div className="flex flex-col items-center justify-center opacity-50 py-12">
                <ImageIcon className="h-12 w-12 mb-2" />
                <span>Image not available for preview</span>
              </div>
            )}
          </div>
          
          <DialogFooter className="p-4 bg-black/60 border-t border-white/10 flex sm:justify-end gap-2 shrink-0 mt-auto">
            <Button 
              type="button"
              variant="outline" 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPreviewImage(null); }}
              className="text-foreground border-white/20 hover:bg-white/10 hover:text-white"
            >
              Close
            </Button>
            <Button 
              type="button"
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 border-none"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (previewImage) {
                  handleDownloadResource(previewImage);
                }
              }}
            >
              <Download className="h-4 w-4" /> Download Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FilesTab;
