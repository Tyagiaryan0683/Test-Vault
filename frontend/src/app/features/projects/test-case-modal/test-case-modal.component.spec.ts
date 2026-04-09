import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TestCaseModalComponent } from './test-case-modal.component';

describe('TestCaseModalComponent', () => {
  let component: TestCaseModalComponent;
  let fixture: ComponentFixture<TestCaseModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestCaseModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TestCaseModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
