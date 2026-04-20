"use client";

import React, { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LDAP_STATICS } from "@/lib/ldap-constants";
import { addLdapUserAction, updateLdapUserAction } from "@/app/actions/ldap";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { parseLdapDate, formatToLdapDate, extractLdapId } from "@/lib/ldap-utils";

interface LdapFormData {
  givenName: string;
  middleName: string;
  sn: string;
  displayName: string;
  mail: string;
  sAMAccountName: string;
  password?: string;
  employeeID: string;
  department: string;
  title: string;
  physicalDeliveryOfficeName: string;
  mobile: string;
  manager: string;
  wpLevel: string;
  wpWorkType: string;
  wpBirthDate: string;
  wpJoinDate: string;
  wpGender: string;
  wpMaritalStatus: string;
  userAccountControl: string;
  wppersonalemail?: string;
}

interface LdapUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: any; // If provided, we are in Edit mode
  onSuccess?: () => void;
}

export default function LdapUserDialog({ open, onOpenChange, user, onSuccess }: LdapUserDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = !!user;

  const [formData, setFormData] = useState<LdapFormData>({
    givenName: "",
    middleName: "",
    sn: "",
    displayName: "",
    mail: "",
    sAMAccountName: "",
    password: "",
    employeeID: "",
    department: "",
    title: "",
    physicalDeliveryOfficeName: "",
    mobile: "",
    manager: "",
    wpLevel: "1",
    wpWorkType: "1",
    wpBirthDate: "",
    wpJoinDate: "",
    wpGender: "1",
    wpMaritalStatus: "1",
    userAccountControl: "514",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        givenName: user.givenName || "",
        middleName: user.middleName || "",
        sn: user.sn || "",
        displayName: user.displayName || "",
        mail: user.mail || "",
        sAMAccountName: user.sAMAccountName || "",
        employeeID: user.employeeID || "",
        department: extractLdapId(user.department),
        title: extractLdapId(user.title),
        physicalDeliveryOfficeName: extractLdapId(user.physicalDeliveryOfficeName || user.physicaldeliveryofficename),
        mobile: user.mobile || "",
        manager: user.manager || "",
        wpLevel: extractLdapId(user.wpLevel || user.wplevel) || "1",
        wpWorkType: extractLdapId(user.wpWorkType || user.wpworktype) || "1",
        wpBirthDate: parseLdapDate(user.wpBirthDate || user.wpbirthdate),
        wpJoinDate: parseLdapDate(user.wpJoinDate || user.wpjoindate),
        wpGender: extractLdapId(user.wpGender || user.wpgender) || "1",
        wpMaritalStatus: extractLdapId(user.wpMaritalStatus || user.wpmaritalstatus) || "1",
        userAccountControl: user.userAccountControl || "514",
      });
    } else {
      setFormData({
        givenName: "",
        middleName: "",
        sn: "",
        displayName: "",
        mail: "",
        sAMAccountName: "",
        password: "",
        employeeID: "",
        department: "",
        title: "",
        physicalDeliveryOfficeName: "",
        mobile: "",
        manager: "",
        wpLevel: "1",
        wpWorkType: "1",
        wpBirthDate: "",
        wpJoinDate: "",
        wpGender: "1",
        wpMaritalStatus: "1",
        userAccountControl: "514",
      });
    }
  }, [user, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: keyof LdapFormData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Construct a clean attributes payload to avoid "2 things" (duplicate keys) in JS/JSON
      const attributes: any = {
        givenName: formData.givenName,
        sn: formData.sn,
        displayName: formData.displayName,
        mail: formData.mail,
        sAMAccountName: formData.sAMAccountName,
        employeeID: formData.employeeID,
        department: formData.department,
        title: formData.title,
        physicalDeliveryOfficeName: formData.physicalDeliveryOfficeName,
        mobile: formData.mobile,
        manager: formData.manager,
        wplevel: formData.wpLevel,
        wpworktype: formData.wpWorkType,
        wpgender: formData.wpGender,
        wpmaritalstatus: formData.wpMaritalStatus,
        wpbirthdate: formatToLdapDate(formData.wpBirthDate),
        wpjoindate: formatToLdapDate(formData.wpJoinDate),
      };

      if (isEdit) {
        const result = await updateLdapUserAction(user.dn, attributes);
        if (result.success) {
          toast.success(result.message);
          onSuccess?.();
          onOpenChange(false);
        } else {
          toast.error(result.message);
        }
      } else {
        const result = await addLdapUserAction({ ...attributes, password: formData.password });
        if (result.success) {
          toast.success("User created successfully");
          onOpenChange(false);
          onSuccess?.();
        } else {
          toast.error(result.message);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="mb-6">
            <DialogTitle>{isEdit ? "Edit Domain User" : "Add New Domain User"}</DialogTitle>
            <DialogDescription>
              {isEdit ? "Update attributes for the selected domain account." : "Create a new account in the local Active Directory."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Identity</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="givenName">First Name</Label>
                  <Input id="givenName" name="givenName" value={formData.givenName} onChange={handleChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sn">Last Name</Label>
                  <Input id="sn" name="sn" value={formData.sn} onChange={handleChange} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input id="displayName" name="displayName" value={formData.displayName} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sAMAccountName">Username</Label>
                <Input id="sAMAccountName" name="sAMAccountName" value={formData.sAMAccountName} onChange={handleChange} required />
              </div>
              {!isEdit && (
                <div className="space-y-2">
                  <Label htmlFor="password">Initial Password</Label>
                  <Input id="password" name="password" type="password" value={formData.password} onChange={handleChange} required />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="mail">Official Email</Label>
                <Input id="mail" name="mail" type="email" value={formData.mail} onChange={handleChange} required />
              </div>
            </div>

            {/* Employment Info */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Employment</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="employeeID">Employee ID</Label>
                  <Input id="employeeID" name="employeeID" value={formData.employeeID} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Select value={formData.department} onValueChange={(val) => handleSelectChange('department', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Dept" />
                    </SelectTrigger>
                    <SelectContent>
                      {LDAP_STATICS.DEPARTMENTS.map(dept => (
                        <SelectItem key={dept.value} value={dept.value}>{dept.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="wpLevel">Level</Label>
                  <Select value={formData.wpLevel} onValueChange={(val) => handleSelectChange('wpLevel', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Level" />
                    </SelectTrigger>
                    <SelectContent>
                      {LDAP_STATICS.LEVELS.map(level => (
                        <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wpWorkType">Work Type</Label>
                  <Select value={formData.wpWorkType} onValueChange={(val) => handleSelectChange('wpWorkType', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {LDAP_STATICS.WORK_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Job Title</Label>
                <Select value={formData.title} onValueChange={(val) => handleSelectChange('title', val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Title" />
                  </SelectTrigger>
                  <SelectContent>
                    {LDAP_STATICS.TITLES.map(title => (
                      <SelectItem key={title.value} value={title.value}>{title.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="physicalDeliveryOfficeName">Location</Label>
                <Select value={formData.physicalDeliveryOfficeName} onValueChange={(val) => handleSelectChange('physicalDeliveryOfficeName', val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Location" />
                  </SelectTrigger>
                  <SelectContent>
                    {LDAP_STATICS.OFFICES.map(office => (
                      <SelectItem key={office.value} value={office.value}>{office.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* personal info */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personal</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="wpBirthDate">Birth Date</Label>
                  <Input id="wpBirthDate" name="wpBirthDate" type="date" value={formData.wpBirthDate} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wpJoinDate">Join Date</Label>
                  <Input id="wpJoinDate" name="wpJoinDate" type="date" value={formData.wpJoinDate} onChange={handleChange} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="wpGender">Gender</Label>
                  <Select value={formData.wpGender} onValueChange={(val) => handleSelectChange('wpGender', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {LDAP_STATICS.GENDERS.map(g => (
                        <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wpMaritalStatus">Marital Status</Label>
                  <Select value={formData.wpMaritalStatus} onValueChange={(val) => handleSelectChange('wpMaritalStatus', val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {LDAP_STATICS.MARITAL_STATUS.map(s => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input id="mobile" name="mobile" value={formData.mobile} onChange={handleChange} />
              </div>
            </div>

            {/* AD Details */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Directory Advanced</h3>
              <div className="space-y-2">
                <Label htmlFor="manager">Reporting Manager (DN)</Label>
                <Input id="manager" name="manager" value={formData.manager} onChange={handleChange} placeholder="CN=Manager Name,CN=Users,..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="userAccountControl">User Account Control (Flags)</Label>
                <Input id="userAccountControl" name="userAccountControl" value={formData.userAccountControl} onChange={handleChange} />
                <p className="text-[10px] text-muted-foreground italic">Standard: 512 (Active), 544 (PNE), 514 (Disabled)</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="middleName">Middle Name</Label>
                <Input id="middleName" name="middleName" value={formData.middleName} onChange={handleChange} />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-8">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "Update User" : "Create User"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
