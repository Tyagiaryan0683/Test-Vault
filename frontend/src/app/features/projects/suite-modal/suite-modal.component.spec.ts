import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuiteModalComponent } from './suite-modal.component';

describe('SuiteModalComponent', () => {
  let component: SuiteModalComponent;
  let fixture: ComponentFixture<SuiteModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuiteModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SuiteModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
