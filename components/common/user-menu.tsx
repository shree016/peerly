"use client";

import { useState } from "react";

import dynamic from "next/dynamic";

import { useProgress, useRouter } from "@bprogress/next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

import { getMyAccess } from "@/actions/access";
import { logout } from "@/actions/auth";
import { getHasPassword } from "@/actions/password";

import { Loader } from "@/components/icons";
import { resolveProfileImageSrc } from "@/lib/s3/image-url";
import { User as UserType } from "@/types";

import { Logout, User } from "../icons";

// The profile editor (form library, zod, image dropzone) is only needed once
// someone clicks "Profile", so it's split out of the bundle every page loads.
const ProfileDialog = dynamic(
  () =>
    import("@/features/profile/components/profile-dialog").then(
      (m) => m.ProfileDialog,
    ),
  { ssr: false },
);

// Same dialog as the Profile page's "Change password" row, loaded on first use.
const PasswordDialog = dynamic(
  () =>
    import("@/features/profile/components/password-dialog").then(
      (m) => m.PasswordDialog,
    ),
  { ssr: false },
);

interface UserMenuProps {
  user: UserType;
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [profileOpen, setProfileOpen] = useState(false);
  // Mount the (lazy) dialog on first open and keep it mounted afterwards, so
  // its close animation still plays.
  const [profileMounted, setProfileMounted] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordMounted, setPasswordMounted] = useState(false);
  // Google-only accounts "set" a password, others "change" it. Asked only
  // while the menu or dialog is open, and fresh each time, so the label is
  // right straight after a password is added.
  const { data: hasPassword } = useQuery({
    queryKey: ["has-password"],
    queryFn: getHasPassword,
    enabled: popoverOpen || passwordOpen,
    staleTime: 0,
  });
  const { start, stop } = useProgress();
  const { data: access } = useQuery({
    queryKey: ["access"],
    queryFn: getMyAccess,
    staleTime: 1000 * 60 * 5,
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Clear all cached queries
      queryClient.clear();
      // Redirect to login
      router.push("/auth/login");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to logout");
    },
  });

  const initials =
    user.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || user.email[0].toUpperCase();

  const profileImageSrc = resolveProfileImageSrc(user.image, user.updatedAt);

  return (
    <>
      {profileMounted && (
        <ProfileDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          user={user}
        />
      )}
      {passwordMounted && (
        <PasswordDialog
          open={passwordOpen}
          onOpenChange={(open) => {
            setPasswordOpen(open);
            // A password may have just been added: ask again next time.
            if (!open) queryClient.removeQueries({ queryKey: ["has-password"] });
          }}
          mode={hasPassword ? "change" : "set"}
        />
      )}
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className="relative h-9 w-9 rounded-full p-0"
            aria-label="User menu"
          >
            <Avatar className="h-9 w-9">
              <AvatarImage
                key={profileImageSrc}
                src={profileImageSrc}
                alt={user.name || ""}
              />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-0" align="end">
          <div className="flex items-center gap-3 p-4">
            <Avatar className="h-12 w-12 shrink-0">
              <AvatarImage
                key={profileImageSrc}
                src={profileImageSrc}
                alt={user.name || ""}
              />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm leading-none font-medium">{user.name}</p>
              <p
                className="text-muted-foreground truncate text-xs"
                title={user.email}
              >
                {user.email}
              </p>
            </div>
          </div>
          <Separator />
          <div className="p-2">
            <Button
              variant="ghost"
              className="w-full justify-start"
              size="sm"
              onClick={() => {
                start();
                setPopoverOpen(false);
                setProfileMounted(true);
                setProfileOpen(true);
                stop();
              }}
            >
              <User className="mr-2" />
              Profile
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              size="sm"
              // Wait for the answer so the dialog opens in the right mode.
              disabled={hasPassword === undefined}
              onClick={() => {
                setPopoverOpen(false);
                setPasswordMounted(true);
                setPasswordOpen(true);
              }}
            >
              <KeyRound className="mr-2 size-4" />
              {hasPassword === undefined
                ? "Password"
                : hasPassword
                  ? "Change password"
                  : "Set a password"}
            </Button>
            {access?.permissions.includes("access:manage-roles") && (
              <Button
                variant="ghost"
                className="w-full justify-start"
                size="sm"
                onClick={() => {
                  setPopoverOpen(false);
                  router.push("/admin/users");
                }}
              >
                <ShieldCheck className="mr-2 size-4" />
                Admin
              </Button>
            )}
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive hover:bg-destructive/8 w-full justify-start"
              size="sm"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? (
                <Loader className="mr-2 h-4 w-4" />
              ) : (
                <Logout className="mr-2" />
              )}
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
