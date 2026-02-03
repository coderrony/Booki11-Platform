"use client";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { ReactNode } from "react";


import Header from "./Header";
import BackButton from "./BackButton";

type AuthWrapperType={
   children:ReactNode,
   headerLabel:string,
   backButtonLabel:string,
   backButtonHref:string,

}

export const AuthWrapper = ({
  children,
  headerLabel,
  backButtonLabel,
  backButtonHref,

}:AuthWrapperType) => {
  return (
    <Card className="w-full max-w-[400px] mx-auto shadow-md">
      <CardHeader className="p-4 sm:p-6">
        <Header label={headerLabel} />
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0">{children}</CardContent>
     
      <CardFooter className="p-4 sm:p-6 pt-0">
        <BackButton label={backButtonLabel} href={backButtonHref} />
      </CardFooter>
    </Card>
  );
};
