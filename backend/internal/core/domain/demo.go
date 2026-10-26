package domain

type DemoStep struct {
	UserID string
	Action string
}

type DemoScenario struct {
	ID      string
	Title   string
	Outcome string
	Minutes int
	Steps   []DemoStep
}
