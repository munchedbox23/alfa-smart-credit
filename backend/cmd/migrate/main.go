package main

import (
	"context"
	"flag"
	"fmt"
	"os"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/postgres"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
	"github.com/munchedbox23/alfa-smart-credit/backend/migrations"
)

func main() {
	withSeed := flag.Bool("seed", false, "load demo data after migrating")
	flag.Parse()
	if err := run(*withSeed); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

func run(withSeed bool) error {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return fmt.Errorf("DATABASE_URL is required")
	}
	ctx := context.Background()
	pool, err := postgres.Connect(ctx, url)
	if err != nil {
		return err
	}
	defer pool.Close()
	applied, err := postgres.Migrate(ctx, pool, migrations.FS)
	if err != nil {
		return err
	}
	fmt.Printf("applied migrations: %v\n", applied)
	if withSeed {
		if err := seed.Load(ctx, postgres.New(pool).Repos(), system.Bcrypt{}); err != nil {
			return err
		}
		fmt.Println("demo data loaded")
	}
	return nil
}
