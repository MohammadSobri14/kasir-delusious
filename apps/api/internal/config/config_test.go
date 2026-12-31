package config

import "testing"

func TestDeriveSupabaseURLFromDB(t *testing.T) {
	tests := []struct {
		name  string
		dbURL string
		want  string
	}{
		{
			name:  "session pooler URL",
			dbURL: "postgresql://postgres.abcdefghijkl:secret@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres",
			want:  "https://abcdefghijkl.supabase.co",
		},
		{
			name:  "direct DB URL",
			dbURL: "postgresql://postgres:secret@db.abcdefghijkl.supabase.co:5432/postgres",
			want:  "https://abcdefghijkl.supabase.co",
		},
		{
			name:  "non-supabase postgres URL",
			dbURL: "postgresql://postgres:secret@localhost:5432/mydb",
			want:  "",
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := DeriveSupabaseURLFromDB(tc.dbURL)
			if got != tc.want {
				t.Fatalf("got %q, want %q", got, tc.want)
			}
		})
	}
}
