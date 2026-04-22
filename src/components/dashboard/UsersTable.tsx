"use client";

import React, { useState, useEffect } from "react";
import { fetchGraphImage } from "@/services/microsoft-graph";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Key, 
  Trash2, 
  Shield, 
  MoreHorizontal,
  Mail,
  MapPin,
  Briefcase,
  AlertCircle,
  Clock,
  IdCard
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { LDAP_FLAGS, LDAP_STATICS } from "@/lib/ldap-constants";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface UsersTableProps {
  users: any[];
  onViewDetails: (email: string) => void;
  isLoading?: boolean;
  isLdap?: boolean;
  onEditLdap?: (user: any) => void;
  onDeleteLdap?: (dn: string) => void;
  onResetPassword?: (dn: string) => void;
  onToggleStatus?: (dn: string, currentUAC: number, type: string, isOn: boolean) => void;
}

// Helper to get initials and a stable color from name
const getAvatarProps = (name: string = "U") => {
  const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || "?";
  const colors = [
    "bg-blue-500/20 text-blue-400 border-blue-500/30",
    "bg-purple-500/20 text-purple-400 border-purple-500/30",
    "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    "bg-amber-500/20 text-amber-400 border-amber-500/30",
    "bg-rose-500/20 text-rose-400 border-rose-500/30",
    "bg-indigo-500/20 text-indigo-400 border-indigo-500/30"
  ];
  const charCodeSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return { initials, colorClass: colors[charCodeSum % colors.length] };
};

// In-memory cache for photos to prevent redundant 404s and re-fetches
const photoCache: Record<string, string | null> = {};
const failedPhotoCache = new Set<string>();

// Intelligent Avatar component that tries to fetch Azure image for domain users
const AutoAvatar = ({ email, displayName }: { email?: string, displayName: string }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { initials, colorClass } = getAvatarProps(displayName);

  useEffect(() => {
    if (!email || failedPhotoCache.has(email)) return;
    if (photoCache[email]) {
      setImageUrl(photoCache[email]);
      return;
    }

    let isMounted = true;
    const fetchImage = async () => {
      setIsLoading(true);
      try {
        const url = await fetchGraphImage(`/users/${email}/photo/$value`);
        if (isMounted) {
          if (url) {
            photoCache[email] = url;
            setImageUrl(url);
          } else {
            failedPhotoCache.add(email);
          }
        }
      } catch (e) {
        failedPhotoCache.add(email); // Cache the failure to stop 404 spam
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchImage();
    return () => { isMounted = false; };
  }, [email]);

  return (
    <div className={cn(
      "w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-black shadow-inner overflow-hidden",
      !imageUrl && colorClass
    )}>
      {imageUrl ? (
        <img src={imageUrl} alt={displayName} className="w-full h-full object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

// Helper for mapping IDs to names
const mapIdToLabel = (value: string | number, collection: any[]) => {
  if (!value) return null;
  const match = collection.find(item => item.value === value.toString());
  return match ? match.label : null;
};

const UsersTable = ({ 
  users, 
  onViewDetails, 
  isLoading, 
  isLdap, 
  onEditLdap, 
  onDeleteLdap, 
  onResetPassword,
  onToggleStatus 
}: UsersTableProps) => {
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 12;
  
  const totalPages = Math.ceil(users.length / pageSize);
  const paginatedUsers = users.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const handleNext = () => {
    if (currentPage < totalPages - 1) setCurrentPage(p => p + 1);
  };

  const handlePrevious = () => {
    if (currentPage > 0) setCurrentPage(p => p - 1);
  };

  const StatusIndicator = ({ active, onClick, label, activeColor = "emerald" }: { active: boolean, onClick: () => void, label: string, activeColor?: string }) => (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div 
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className={cn(
              "w-2.5 h-2.5 rounded-full cursor-pointer transition-all border border-black/20",
              active 
                ? (activeColor === "emerald" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] scale-110" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)] scale-110")
                : "bg-zinc-800 hover:bg-zinc-700 hover:scale-105"
            )}
          />
        </TooltipTrigger>
        <TooltipContent side="top" className="text-[10px] px-2 py-1 bg-zinc-900 border-zinc-800 text-white font-medium uppercase tracking-wider">
          {label}: <span className={active ? "text-emerald-400" : "text-zinc-500"}>{active ? "ON" : "OFF"}</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="bg-background relative rounded-2xl border border-border/60 shadow-xl overflow-hidden backdrop-blur-sm group/container">
      <div className="overflow-x-auto custom-scrollbar">
        <Table>
          <TableHeader className="bg-muted/40 border-b border-border/50">
            <TableRow className="hover:bg-transparent border-none">
              <TableHead className="w-[100px] text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 pl-8">Emp ID</TableHead>
              <TableHead className="min-w-[240px] text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70">User Identity</TableHead>
              <TableHead className="min-w-[180px] text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70">Department & Function</TableHead>
              <TableHead className="min-w-[120px] text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70">Location</TableHead>
              <TableHead className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 px-2">Disabled</TableHead>
              <TableHead className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 px-2">Locked</TableHead>
              <TableHead className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 px-2">PNE</TableHead>
              <TableHead className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 px-2">MCP</TableHead>
              <TableHead className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70 px-2">CCP</TableHead>
              <TableHead className="text-right pr-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
               Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i} className="border-border/30">
                  <TableCell colSpan={isLdap ? 11 : 6} className="h-20 px-8">
                    <div className="flex items-center gap-4 animate-pulse">
                       <div className="w-10 h-10 rounded-full bg-muted/50" />
                       <div className="space-y-2 flex-1">
                          <div className="h-3 w-1/4 bg-muted/50 rounded" />
                          <div className="h-2 w-1/3 bg-muted/30 rounded" />
                       </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : paginatedUsers.length > 0 ? (
              paginatedUsers.map((user, index) => {
                const userId = user.id || user.dn || user.userPrincipalName;
                const email = user.mail || user.userPrincipalName;
                
                // LDAP & Cloud Flags
                const uac = isLdap ? parseInt(user.userAccountControl || '512') : 0;
                const isAD = isLdap ? !!(uac & LDAP_FLAGS.ACCOUNT_DISABLED) : (user.accountEnabled === false);
                const isPNE = isLdap ? !!(uac & LDAP_FLAGS.PASSWORD_NEVER_EXPIRES) : false;
                const isCCP = isLdap ? !!(uac & LDAP_FLAGS.USER_CANNOT_CHANGE_PASSWORD) : false;
                const isLocked = isLdap ? (user.lockoutTime && parseInt(user.lockoutTime) > 0) : false;
                const isMCP = isLdap ? (user.pwdLastSet && parseInt(user.pwdLastSet) === 0) : false;

                // Mappings from adstatics
                const office = mapIdToLabel(user.physicalDeliveryOfficeName, LDAP_STATICS.OFFICES);
                const dept = mapIdToLabel(user.department, LDAP_STATICS.DEPARTMENTS);
                const title = mapIdToLabel(user.title, LDAP_STATICS.TITLES);
                const avatar = getAvatarProps(user.displayName);

                return (
                  <TableRow 
                    key={userId} 
                    className="group border-border/30 hover:bg-muted/20 transition-all duration-300"
                  >
                    <TableCell className="pl-8 py-4">
                      <div className="flex items-center gap-2">
                        <IdCard className="h-3 w-3 text-muted-foreground/40" />
                        <span className="font-mono text-[11px] font-bold text-muted-foreground group-hover:text-foreground transition-colors">
                          {user.employeeID || (currentPage * pageSize + index + 1).toString().padStart(3, '0')}
                        </span>
                      </div>
                    </TableCell>
                    
                    <TableCell 
                      className="cursor-pointer py-4"
                      onClick={() => isLdap ? onEditLdap?.(user) : onViewDetails(email)}
                    >
                      <div className="flex items-center gap-4">
                        <AutoAvatar email={email} displayName={user.displayName} />
                        <div className="space-y-0.5">
                          <div className="text-[14px] font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                            {user.displayName}
                          </div>
                          <div className="text-[11px] text-muted-foreground/70 flex items-center gap-1.5 leading-none font-medium">
                            <Mail className="h-2.5 w-2.5 opacity-50" />
                            {email}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <div className="space-y-1.5">
                        <div className="text-[12px] font-semibold text-foreground/90 leading-tight flex items-center gap-2">
                          <Briefcase className="h-3 w-3 text-muted-foreground/50" />
                          {title || user.jobTitle || "Active Member"}
                        </div>
                        <div className="inline-flex items-center">
                          <Badge variant="secondary" className="h-[18px] text-[9px] px-2 bg-muted/60 text-muted-foreground border-border/40 font-bold uppercase tracking-wide rounded-md">
                            {dept || "General Business"}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      {office ? (
                        <div className="flex items-center gap-2 text-[12px] font-bold text-foreground/80">
                          <div className="h-5 w-5 rounded bg-foreground/5 flex items-center justify-center border border-foreground/10">
                            <MapPin className="h-3 w-3 text-primary/80" />
                          </div>
                          {office}
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/40 italic">Not Assigned</span>
                      )}
                    </TableCell>

                    <TableCell className="text-center px-2 py-4">
                       <StatusIndicator active={!!isAD} label="Account Disabled" activeColor="red" onClick={() => onToggleStatus?.(user.dn, uac, 'ad', !!isAD)} />
                    </TableCell>
                    <TableCell className="text-center px-2 py-4">
                       <StatusIndicator active={!!isLocked} label="Account Locked" activeColor="red" onClick={() => isLocked && onToggleStatus?.(user.dn, uac, 'al', !!isLocked)} />
                    </TableCell>
                    <TableCell className="text-center px-2 py-4">
                       <StatusIndicator active={!!isPNE} label="Password Never Expires" onClick={() => onToggleStatus?.(user.dn, uac, 'pne', !!isPNE)} />
                    </TableCell>
                    <TableCell className="text-center px-2 py-4">
                       <StatusIndicator active={!!isMCP} label="Must Change Password" activeColor="red" onClick={() => onToggleStatus?.(user.dn, uac, 'umcp', !!isMCP)} />
                    </TableCell>
                    <TableCell className="text-center px-2 py-4">
                       <StatusIndicator active={!!isCCP} label="Cannot Change Password" onClick={() => onToggleStatus?.(user.dn, uac, 'uccp', !!isCCP)} />
                    </TableCell>

                    <TableCell className="text-right pr-8 py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:bg-muted/80 rounded-xl transition-all border border-transparent hover:border-border/50">
                            <MoreHorizontal className="h-5 w-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 bg-background/95 backdrop-blur-md border-border shadow-2xl rounded-xl">
                          <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 px-4 py-3">Management</DropdownMenuLabel>
                          <DropdownMenuSeparator className="bg-border/40" />
                          {isLdap ? (
                            <div className="p-1">
                              <DropdownMenuItem onClick={() => onEditLdap?.(user)} className="text-[12px] font-semibold h-10 rounded-lg px-3 focus:bg-primary/10 focus:text-primary cursor-pointer">
                                <Shield className="mr-3 h-4 w-4" /> Edit Attributes
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onResetPassword?.(user.dn)} className="text-[12px] font-semibold h-10 rounded-lg px-3 focus:bg-primary/10 focus:text-primary cursor-pointer">
                                <Key className="mr-3 h-4 w-4" /> Hard Reset Pwd
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="bg-border/40" />
                              <DropdownMenuItem onClick={() => onDeleteLdap?.(user.dn)} className="text-[12px] font-semibold h-10 rounded-lg px-3 text-red-500 focus:bg-red-500/10 focus:text-red-500 cursor-pointer">
                                <Trash2 className="mr-3 h-4 w-4" /> Delete Directory Identity
                              </DropdownMenuItem>
                            </div>
                          ) : (
                            <div className="p-1">
                              <DropdownMenuItem onClick={() => onViewDetails(email)} className="text-[12px] font-semibold h-10 rounded-lg px-3 focus:bg-primary/10 focus:text-primary cursor-pointer">
                                <Shield className="mr-3 h-4 w-4" /> Analyze Entra ID
                              </DropdownMenuItem>
                            </div>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={isLdap ? 11 : 6} className="py-32 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3 opacity-30">
                    <AlertCircle className="h-10 w-10 text-muted-foreground" />
                    <p className="text-[14px] font-medium tracking-tight">No directory members match your search criteria</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="px-8 py-5 flex items-center justify-between border-t border-border/40 bg-muted/40 backdrop-blur-sm">
        <div className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.15em]">
          <span className="text-foreground">Page {currentPage + 1}</span> 
          <span className="mx-2 text-border select-none">/</span> 
          <span>{totalPages || 1}</span>
          <span className="mx-4 text-border/30 select-none">|</span>
          <span className="text-foreground">{users.length}</span> Total Identities
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevious}
            disabled={currentPage === 0}
            className="h-9 px-4 text-[11px] font-black tracking-widest border-border/60 hover:bg-background rounded-xl hover:shadow-sm"
          >
            <ChevronLeft className="h-3.5 w-3.5 mr-2" /> PREVIOUS
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNext}
            disabled={currentPage === totalPages - 1 || totalPages === 0}
            className="h-9 px-4 text-[11px] font-black tracking-widest border-border/60 hover:bg-background rounded-xl hover:shadow-sm"
          >
            NEXT <ChevronRight className="h-3.5 w-3.5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UsersTable;
