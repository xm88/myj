// 公开版本只认仓库根目录的 version.json。健康检查、公开配置和默认客户端的 package.json 都跟它对齐。

package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestPublicVersionHasOneSource(t *testing.T) {
	a := testApp(t)
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	assertPublicVersion(t, health, cfg)

	root, err := filepath.Abs("..")
	if err != nil {
		t.Fatal(err)
	}
	if got := readJSONVersion(t, filepath.Join(root, "version.json")); got != gameVersion {
		t.Fatalf("version.json %s gameVersion %s", got, gameVersion)
	}
	for _, rel := range []string{"package.json", "web/package.json", "server/package.json"} {
		if got := readJSONVersion(t, filepath.Join(root, rel)); got != gameVersion {
			t.Fatalf("%s %s want %s", rel, got, gameVersion)
		}
	}
	if got := readJSONVersion(t, filepath.Join(root, "web-vue", "package.json")); got != "0.5.2" {
		t.Fatalf("vue rollback version %s", got)
	}
}

func readJSONVersion(t *testing.T, path string) string {
	t.Helper()
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	var doc map[string]any
	if err = json.Unmarshal(raw, &doc); err != nil {
		t.Fatal(err)
	}
	version, _ := doc["version"].(string)
	if version == "" {
		t.Fatalf("%s missing version", path)
	}
	return version
}
