import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

import { getAvatarInitials } from "../lib/profile-utils";

import { cn } from "@/lib/utils";


interface UserAvatarProps {

  name?: string | null;

  avatarUrl?: string | null;

  className?: string;

  fallbackClassName?: string;

}


export function UserAvatar({ name, avatarUrl, className, fallbackClassName }: UserAvatarProps) {

  const initials = getAvatarInitials(name);


  return (

    <Avatar className={cn("h-10 w-10 border border-border shadow-sm", className)}>

      <AvatarImage 

        src={avatarUrl || undefined} 

        alt={name || "User Avatar"} 

        className="object-cover"

      />

      <AvatarFallback 

        className={cn("bg-primary text-primary-foreground font-semibold", fallbackClassName)}

      >

        {initials}

      </AvatarFallback>

    </Avatar>

  );

}