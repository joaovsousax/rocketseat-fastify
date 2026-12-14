import { z } from "zod";

export const signUpBodySchema = z
  .object({
    firstName: z.string().min(1).meta({
      description: "First name of the user.",
      examples: ["John"],
    }),
    lastName: z.string().min(1).meta({
      description: "Last name of the user.",
      examples: ["Doe"],
    }),
    email: z.email().meta({
      description: "Email address of the user.",
      examples: ["john.doe@example.com"],
    }),
    password: z.string().min(1).meta({
      description: "Password for the account.",
      examples: ["securePassword123"],
    }),
    confirmPassword: z.string().min(1).meta({
      description: "Password confirmation.",
      examples: ["securePassword123"],
    }),
    role: z.enum(["user", "admin"]).optional().meta({
      description: "User role (default: user).",
      examples: ["user"],
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type SignUpBody = z.infer<typeof signUpBodySchema>;

export const signUpResponseSchema = z.object({
  id: z.string().meta({
    description: "Unique identifier of the user.",
  }),
  firstName: z.string().meta({
    description: "First name of the user.",
  }),
  lastName: z.string().meta({
    description: "Last name of the user.",
  }),
  email: z.email().meta({
    description: "Email address of the user.",
  }),
  role: z.enum(["user", "admin"]).meta({
    description: "User role.",
  }),
  createdAt: z.date().meta({
    description: "Creation date and time (ISO 8601).",
  }),
  updatedAt: z.date().meta({
    description: "Last update date and time (ISO 8601).",
  }),
  active: z.boolean().meta({
    description: "Whether the user account is active.",
  }),
}).meta({ description: "Created user." });

export const signInBodySchema = z.object({
  email: z.email().meta({
    description: "Email address of the user.",
    examples: ["john.doe@example.com"],
  }),
  password: z.string().min(1).meta({
    description: "Password for the account.",
    examples: ["securePassword123"],
  }),
});

export type SignInBody = z.infer<typeof signInBodySchema>;

export const signInResponseSchema = z.object({
  accessToken: z.string().meta({
    description: "JWT access token (short-lived).",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
  refreshToken: z.string().meta({
    description: "JWT refresh token (long-lived).",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
  accessTokenExpiresIn: z.number().meta({
    description: "Access token expiration time in seconds.",
    examples: [900],
  }),
}).meta({ description: "Authentication response with access and refresh tokens." });

export const refreshTokenBodySchema = z.object({
  refreshToken: z.string().meta({
    description: "Refresh token to obtain a new access token.",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
});

export type RefreshTokenBody = z.infer<typeof refreshTokenBodySchema>;

export const refreshTokenResponseSchema = z.object({
  accessToken: z.string().meta({
    description: "New JWT access token (short-lived).",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
  refreshToken: z.string().meta({
    description: "New JWT refresh token (long-lived).",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
  accessTokenExpiresIn: z.number().meta({
    description: "Access token expiration time in seconds.",
    examples: [900],
  }),
}).meta({ description: "Token refresh response with new access and refresh tokens." });

export const logoutBodySchema = z.object({
  refreshToken: z.string().optional().meta({
    description: "Optional refresh token to also revoke.",
    examples: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
  }),
});

export type LogoutBody = z.infer<typeof logoutBodySchema>;

export const logoutResponseSchema = z.object({
  message: z.string().meta({
    description: "Logout success message.",
    examples: ["Successfully logged out."],
  }),
}).meta({ description: "Logout response." });